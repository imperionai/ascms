// src/lib/fee/fee.service.ts
// Fee management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no FeeServiceError class.
// logger.admin() used for all fee management audit events via safeLog().
// Services return raw Prisma types — route handlers handle serialization.
// OVERDUE status is computed lazily at the service layer and never written to DB.
// PAID/PARTIAL are written by payment.service.ts after a payment completes —
// never set here.
//
// Phase 8.1 (StudentBatch billing redesign): FeeRecord now belongs to
// StudentBatch, not Student directly — one FeeRecord per sport enrollment
// per month. The former blockedMultiBatch safeguard is gone entirely: every
// active StudentBatch is independently and correctly billable, so there is
// nothing left to guess or block.
//
// Total Paid / Remaining Balance are ALWAYS computed on read from the
// payments already being returned — never stored as columns on FeeRecord.
// This is the one thing kept dynamic per the locked architecture decision;
// FeeRecord.status itself (PENDING/PARTIAL/PAID/WAIVED) remains a written
// column, same pattern as it always has been, updated by payment.service.ts.
//
// Phase 8.1 Batch 8b: listFeesService gains search/sportId/batchId — all
// three merge into a single studentBatch where-clause, built incrementally,
// so studentId/sportId/batchId/search can all be combined (AND semantics)
// without overwriting each other. buildStudentSearchFilter is shared with
// payment.service.ts and receipt.service.ts (src/lib/search.ts) so the
// "search by student name/username/ID" definition lives in exactly one
// place.

import { Prisma, FeeStatus } from '@prisma/client'
import { prisma }            from '@/lib/prisma'
import { logger }            from '@/lib/logger'
import { AppError, Errors }  from '@/lib/errors'
import { buildStudentSearchFilter } from '@/lib/search'
import type {
  GenerateFeeInput,
  ListFeesInput,
} from '@/lib/validators/fee'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface FeeRecordSport {
  id:   number
  name: string
}

export interface FeeRecordCoach {
  id:       number
  fullName: string
}

export interface FeeRecordBatch {
  id:    number
  name:  string
  sport: FeeRecordSport
  coach: FeeRecordCoach
}

export interface FeeRecordStudent {
  id:       number
  fullName: string
  user: {
    username: string
  }
}

export interface FeeRecordStudentBatch {
  id:      number
  student: FeeRecordStudent
  batch:   FeeRecordBatch
}

export interface PaymentSummary {
  id:     number
  method: string
  status: string
  amount: Prisma.Decimal
  paidAt: Date | null
  notes:  string | null
}

export interface FeeRecordSummary {
  id:               number
  month:            number
  year:             number
  amount:           Prisma.Decimal
  dueDate:          Date
  status:           FeeStatus          // resolved status — may differ from raw DB value
  createdAt:        Date
  studentBatch:     FeeRecordStudentBatch
  totalPaid:        Prisma.Decimal
  remainingBalance: Prisma.Decimal
}

export interface FeeRecordDetail {
  id:               number
  month:            number
  year:             number
  amount:           Prisma.Decimal
  dueDate:          Date
  status:           FeeStatus          // resolved status — may differ from raw DB value
  createdAt:        Date
  updatedAt:        Date
  studentBatch:     FeeRecordStudentBatch
  payments:         PaymentSummary[]
  totalPaid:        Prisma.Decimal
  remainingBalance: Prisma.Decimal
}

export interface ListFeesResult {
  fees: FeeRecordSummary[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

export interface FeeGenerationResult {
  month:     number
  year:      number
  generated: number
  skipped:   number
  total:     number
}

// Phase 8.1: gained studentBatch (batch/sport/coach) — the student's own
// fees view previously had no way to distinguish which sport a fee record
// belonged to once a student could have more than one active enrollment.

export interface StudentFeeBatch {
  name:  string
  sport: { name: string }
  coach: { fullName: string }
}

export interface StudentFeeStudentBatch {
  batch: StudentFeeBatch
}

export interface StudentFeeRecord {
  id:               number
  month:            number
  year:             number
  amount:           Prisma.Decimal
  dueDate:          Date
  status:           FeeStatus          // resolved status — may differ from raw DB value
  createdAt:        Date
  payments:         PaymentSummary[]
  totalPaid:        Prisma.Decimal
  remainingBalance: Prisma.Decimal
  studentBatch:     StudentFeeStudentBatch
}

// ── resolveFeeStatus ────────────────────────────────────────────────────────────
// Single source of truth for OVERDUE computation.
// OVERDUE is never written to DB.
// A PENDING record past its dueDate is returned as OVERDUE in all API responses.
// PARTIAL, PAID, and WAIVED pass through unchanged.

export function resolveFeeStatus(status: FeeStatus, dueDate: Date): FeeStatus {
  if (status === FeeStatus.PENDING && dueDate < new Date()) {
    return FeeStatus.OVERDUE
  }
  return status
}

// ── computeFeeBalance ───────────────────────────────────────────────────────────
// Total Paid / Remaining Balance are always derived here from the payments
// array already being returned by the caller — never stored as columns.
// Only COMPLETED payments count toward the total; PENDING/FAILED/REFUNDED
// payment attempts do not reduce the balance.

export function computeFeeBalance(
  amount:   Prisma.Decimal,
  payments: { status: string; amount: Prisma.Decimal }[]
): { totalPaid: Prisma.Decimal; remainingBalance: Prisma.Decimal } {

  const totalPaid = payments
    .filter((p) => p.status === 'COMPLETED')
    .reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0))

  const rawRemaining = amount.sub(totalPaid)
  const remainingBalance = rawRemaining.isNegative()
    ? new Prisma.Decimal(0)
    : rawRemaining

  return { totalPaid, remainingBalance }
}

// ── computeFeeDueDate ────────────────────────────────────────────────────────
// Last day of the given fee month at 23:59:59.999 UTC. Single source of
// truth for due-date calculation — shared by generateFeesService and
// approveRegistrationService's joining-month fee creation, so both paths
// always agree on what "due date" means for a given month/year.

export function computeFeeDueDate(month: number, year: number): Date {
  // new Date(Date.UTC(year, month, 0)) → day 0 of next month = last day of the fee month
  return new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))
}

// ── buildFeeRecordCreateData ───────────────────────────────────────────────────
// Single source of truth for a new FeeRecord's shape: amount snapshotted
// from the batch's monthlyFee, dueDate via computeFeeDueDate, status always
// PENDING. Used by generateFeesService (bulk, via createMany) and
// approveRegistrationService (one per StudentBatch, inside its own
// transaction) — both call sites end up with an identical FeeRecord shape
// for a given (studentBatchId, monthlyFee, month, year); there is exactly
// one place that decides what a "new fee" looks like.
//
// Returns a plain data shape rather than a specific Prisma-generated type,
// so it structurally satisfies both createMany's array input and a single
// create's data input without either caller needing a cast.

export interface FeeRecordCreateData {
  studentBatchId: number
  month:          number
  year:           number
  amount:         Prisma.Decimal
  dueDate:        Date
  status:         FeeStatus
}

export function buildFeeRecordCreateData(
  studentBatchId: number,
  monthlyFee:      Prisma.Decimal,
  month:           number,
  year:            number
): FeeRecordCreateData {
  return {
    studentBatchId,
    month,
    year,
    amount:  monthlyFee,
    dueDate: computeFeeDueDate(month, year),
    status:  FeeStatus.PENDING,
  }
}

// ── translateStatusFilter ────────────────────────────────────────────────────────
// Translates the API-level status filter into a Prisma-compatible where clause.
// OVERDUE cannot be filtered via a direct DB column — it maps to PENDING + dueDate < now.
// PENDING maps to PENDING + dueDate >= now (excludes overdue records).
// PARTIAL, PAID, and WAIVED map directly to their DB values.
//
// Exported so receipt.service.ts can reuse the exact same OVERDUE-lazy
// logic when filtering receipts by their underlying FeeRecord's status —
// one definition, not two.

export function translateStatusFilter(
  status: FeeStatus
): Prisma.FeeRecordWhereInput {
  const now = new Date()

  switch (status) {
    case FeeStatus.OVERDUE:
      return { status: FeeStatus.PENDING, dueDate: { lt: now } }
    case FeeStatus.PENDING:
      return { status: FeeStatus.PENDING, dueDate: { gte: now } }
    case FeeStatus.PAID:
      return { status: FeeStatus.PAID }
    case FeeStatus.WAIVED:
      return { status: FeeStatus.WAIVED }
    case FeeStatus.PARTIAL:
      return { status: FeeStatus.PARTIAL }
  }
}

// ── compute3MonthWindow ───────────────────────────────────────────────────────────
// Returns current month + previous 2 months as (month, year) pairs.
// Handles year boundary correctly — e.g. February 2027 → Dec 2026, Jan 2027, Feb 2027.
// Month is 1-indexed (1 = January, 12 = December).

export function compute3MonthWindow(
  now: Date
): Array<{ month: number; year: number }> {
  const result: Array<{ month: number; year: number }> = []

  for (let i = 0; i < 3; i++) {
    // Date constructor month is 0-indexed; subtract i months then read back
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    result.push({
      month: d.getMonth() + 1,  // convert back to 1-indexed
      year:  d.getFullYear(),
    })
  }

  return result
}

// ── feeRecordStudentBatchSelect ─────────────────────────────────────────────────
// Shared nested select for studentBatch → student/batch/sport/coach, used by
// every fee query below. Kept as one constant so the shape only needs
// updating in one place if it ever changes.

const feeRecordStudentBatchSelect = {
  select: {
    id: true,
    student: {
      select: {
        id:       true,
        fullName: true,
        user: {
          select: { username: true },
        },
      },
    },
    batch: {
      select: {
        id:   true,
        name: true,
        sport: {
          select: { id: true, name: true },
        },
        coach: {
          select: { id: true, fullName: true },
        },
      },
    },
  },
} satisfies { select: Prisma.StudentBatchSelect }

// ── generateFeesService ──────────────────────────────────────────────────────────
// Generates FeeRecord rows for every eligible StudentBatch for the given
// month + year — one FeeRecord per active sport enrollment, not per student.
//
// Eligibility criteria (all must be true):
//   1. Student's User.status = ACTIVE
//   2. StudentBatch.isActive = true
//   3. StudentBatch → Batch.isActive = true
//   4. No existing FeeRecord for (studentBatchId, month, year)
//
// Amount is snapshotted from Batch.monthlyFee at generation time.
// dueDate is set to the last moment of the last day of the fee month.
// Duplicate protection: createMany with skipDuplicates as final safety net.
// Ineligible StudentBatch rows are silently skipped (counted in skipped) —
// there is no longer any category of "blocked" enrollment; a StudentBatch
// is either eligible and billed, or ineligible and skipped.

export async function generateFeesService(
  input:       GenerateFeeInput,
  adminUserId: number
): Promise<FeeGenerationResult> {

  const { month, year } = input

  // 1. Fetch every active StudentBatch belonging to an active student and an
  //    active batch — each row is independently billable.
  const eligibleBatches = await prisma.studentBatch.findMany({
    where: {
      isActive: true,
      student: {
        user: { status: 'ACTIVE' },
      },
      batch: {
        isActive: true,
      },
    },
    select: {
      id: true,
      batch: {
        select: {
          monthlyFee: true,
        },
      },
    },
  })

  const total = eligibleBatches.length

  if (total === 0) {
    throw new AppError(
      'No eligible student batches found for fee generation',
      404,
      'NOT_FOUND'
    )
  }

  // 2. Find StudentBatch rows that already have a fee record for this month + year
  const existingRecords = await prisma.feeRecord.findMany({
    where: {
      month,
      year,
      studentBatchId: { in: eligibleBatches.map((sb) => sb.id) },
    },
    select: { studentBatchId: true },
  })

  const existingStudentBatchIds = new Set(
    existingRecords.map((r) => r.studentBatchId)
  )

  // 3. Build create payloads for enrollments without an existing record —
  //    buildFeeRecordCreateData is the single source of truth for a new
  //    FeeRecord's shape, shared with approveRegistrationService.
  const toCreate: FeeRecordCreateData[] = []

  for (const studentBatch of eligibleBatches) {
    if (existingStudentBatchIds.has(studentBatch.id)) {
      continue
    }

    toCreate.push(
      buildFeeRecordCreateData(studentBatch.id, studentBatch.batch.monthlyFee, month, year)
    )
  }

  const skipped   = total - toCreate.length
  const generated = toCreate.length

  // 4. Bulk insert with skipDuplicates as final safety net against race conditions
  if (toCreate.length > 0) {
    await prisma.feeRecord.createMany({
      data:           toCreate,
      skipDuplicates: true,
    })
  }

  await safeLog('FEE_GENERATED', {
    month,
    year,
    generated,
    skipped,
    total,
  }, adminUserId)

  return { month, year, generated, skipped, total }
}

// ── listFeesService ──────────────────────────────────────────────────────────────
// Returns paginated fee records for admin view.
// Supports filtering by studentId, sportId, batchId (all join through
// studentBatch), search (student name/username/ID — see buildStudentSearchFilter),
// month, year, and status.
// OVERDUE filter is translated to { status: PENDING, dueDate: { lt: now } }.
// PENDING filter is translated to { status: PENDING, dueDate: { gte: now } }.
// All returned records have their status resolved before returning, and
// totalPaid/remainingBalance computed from their payments.
//
// studentId/sportId/batchId/search all narrow through the SAME
// studentBatch relation — built incrementally into one object so they
// compose (AND semantics) instead of overwriting each other if more than
// one is supplied at once.

export async function listFeesService(
  input: ListFeesInput
): Promise<ListFeesResult> {

  const { page, limit, studentId, sportId, batchId, search, month, year, status } = input
  const skip = (page - 1) * limit

  const where: Prisma.FeeRecordWhereInput = {}

  const studentBatchWhere: Prisma.StudentBatchWhereInput = {}
  if (studentId !== undefined) studentBatchWhere.studentId = studentId
  if (batchId !== undefined) studentBatchWhere.batchId = batchId
  if (sportId !== undefined) studentBatchWhere.batch = { sportId }
  if (search) studentBatchWhere.student = buildStudentSearchFilter(search)
  if (Object.keys(studentBatchWhere).length > 0) {
    where.studentBatch = studentBatchWhere
  }

  if (month !== undefined) {
    where.month = month
  }

  if (year !== undefined) {
    where.year = year
  }

  if (status !== undefined) {
    Object.assign(where, translateStatusFilter(status as FeeStatus))
  }

  const [rawFees, total] = await prisma.$transaction([
    prisma.feeRecord.findMany({
      where,
      select: {
        id:        true,
        month:     true,
        year:      true,
        amount:    true,
        dueDate:   true,
        status:    true,
        createdAt: true,
        studentBatch: feeRecordStudentBatchSelect,
        payments: {
          select: {
            id:     true,
            method: true,
            status: true,
            amount: true,
            paidAt: true,
            notes:  true,
          },
        },
      },
      orderBy: [
        { year:  'desc' },
        { month: 'desc' },
      ],
      skip,
      take: limit,
    }),
    prisma.feeRecord.count({ where }),
  ])

  const fees: FeeRecordSummary[] = rawFees.map((fee) => {
    const { totalPaid, remainingBalance } = computeFeeBalance(fee.amount, fee.payments)
    return {
      id:           fee.id,
      month:        fee.month,
      year:         fee.year,
      amount:       fee.amount,
      dueDate:      fee.dueDate,
      createdAt:    fee.createdAt,
      studentBatch: fee.studentBatch,
      status:       resolveFeeStatus(fee.status, fee.dueDate),
      totalPaid,
      remainingBalance,
    }
  })

  return {
    fees,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getFeeService ────────────────────────────────────────────────────────────────
// Returns full fee record detail including payment history and computed
// totalPaid/remainingBalance.
// Razorpay internal fields (orderId, paymentId, signature) are excluded —
// those are payment.service.ts concerns.

export async function getFeeService(
  feeRecordId: number
): Promise<FeeRecordDetail> {

  const raw = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:        true,
      month:     true,
      year:      true,
      amount:    true,
      dueDate:   true,
      status:    true,
      createdAt: true,
      updatedAt: true,
      studentBatch: feeRecordStudentBatchSelect,
      payments: {
        select: {
          id:     true,
          method: true,
          status: true,
          amount: true,
          paidAt: true,
          notes:  true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!raw) {
    throw Errors.NOT_FOUND('Fee record')
  }

  const { totalPaid, remainingBalance } = computeFeeBalance(raw.amount, raw.payments)

  return {
    id:           raw.id,
    month:        raw.month,
    year:         raw.year,
    amount:       raw.amount,
    dueDate:      raw.dueDate,
    createdAt:    raw.createdAt,
    updatedAt:    raw.updatedAt,
    studentBatch: raw.studentBatch,
    payments:     raw.payments,
    status:       resolveFeeStatus(raw.status, raw.dueDate),
    totalPaid,
    remainingBalance,
  }
}

// ── waiveFeeService ──────────────────────────────────────────────────────────────
// Sets FeeRecord.status = WAIVED for PENDING or OVERDUE records.
// PAID and PARTIAL records cannot be waived — payment already in progress
// or completed.
// WAIVED records cannot be waived again.
// OVERDUE is checked via lazy resolution — DB value is PENDING with dueDate < now.

export async function waiveFeeService(
  feeRecordId: number,
  adminUserId: number
): Promise<FeeRecordDetail> {

  // 1. Fetch current record
  const existing = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:             true,
      status:         true,
      dueDate:        true,
      studentBatchId: true,
      month:          true,
      year:           true,
    },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Resolve actual status (catches lazy OVERDUE)
  const resolvedStatus = resolveFeeStatus(existing.status, existing.dueDate)

  // 3. Guard: cannot waive a PAID or PARTIAL record — payment already in progress
  if (resolvedStatus === FeeStatus.PAID || resolvedStatus === FeeStatus.PARTIAL) {
    throw Errors.DUPLICATE_PAYMENT()
  }

  // 4. Guard: cannot waive an already-WAIVED record
  if (resolvedStatus === FeeStatus.WAIVED) {
    throw new AppError(
      'Fee record is already waived',
      409,
      'ALREADY_EXISTS'
    )
  }

  // 5. resolvedStatus is PENDING or OVERDUE — both are waivable
  const updated = await prisma.feeRecord.update({
    where: { id: feeRecordId },
    data:  { status: FeeStatus.WAIVED },
    select: {
      id:        true,
      month:     true,
      year:      true,
      amount:    true,
      dueDate:   true,
      status:    true,
      createdAt: true,
      updatedAt: true,
      studentBatch: feeRecordStudentBatchSelect,
      payments: {
        select: {
          id:     true,
          method: true,
          status: true,
          amount: true,
          paidAt: true,
          notes:  true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  await safeLog('FEE_WAIVED', {
    feeRecordId,
    studentBatchId: existing.studentBatchId,
    month:          existing.month,
    year:           existing.year,
  }, adminUserId)

  const { totalPaid, remainingBalance } = computeFeeBalance(updated.amount, updated.payments)

  // WAIVED is a DB-written value — no lazy resolution needed here
  return {
    id:           updated.id,
    month:        updated.month,
    year:         updated.year,
    amount:       updated.amount,
    dueDate:      updated.dueDate,
    createdAt:    updated.createdAt,
    updatedAt:    updated.updatedAt,
    studentBatch: updated.studentBatch,
    payments:     updated.payments,
    status:       FeeStatus.WAIVED,
    totalPaid,
    remainingBalance,
  }
}

// ── deleteFeeService ──────────────────────────────────────────────────────────────
// Hard-deletes a fee record.
// Allowed ONLY when resolved status = PENDING (not yet overdue).
// PARTIAL, PAID, WAIVED, and OVERDUE records cannot be deleted.
// "Admin may delete pending dues manually" — FINAL_REQUIREMENTS.
// OVERDUE is excluded because an overdue record is no longer a "pending due"
// in the clean sense — it represents a lapsed obligation. PARTIAL is
// excluded because a payment has already been recorded against it.

export async function deleteFeeService(
  feeRecordId: number,
  adminUserId: number
): Promise<{ feeRecordId: number }> {

  // 1. Fetch current record
  const existing = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:             true,
      status:         true,
      dueDate:        true,
      studentBatchId: true,
      month:          true,
      year:           true,
    },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Resolve actual status — lazy OVERDUE check
  const resolvedStatus = resolveFeeStatus(existing.status, existing.dueDate)

  // 3. Only truly PENDING records (not overdue, not partial, not paid, not
  //    waived) may be deleted
  if (resolvedStatus !== FeeStatus.PENDING) {
    throw Errors.VALIDATION_ERROR(
      'Only pending fee records can be deleted'
    )
  }

  // 4. Hard delete
  await prisma.feeRecord.delete({
    where: { id: feeRecordId },
  })

  await safeLog('FEE_DELETED', {
    feeRecordId,
    studentBatchId: existing.studentBatchId,
    month:          existing.month,
    year:           existing.year,
  }, adminUserId)

  return { feeRecordId }
}

// ── getStudentFeesService ──────────────────────────────────────────────────────────
// Returns the authenticated student's fee records — across every one of
// their StudentBatch enrollments — for the current month and the previous
// 2 months.
// Year boundary is handled correctly — e.g. Feb 2027 includes Dec 2026.
// All records have their status resolved (lazy OVERDUE applied) and
// totalPaid/remainingBalance computed.
// Accepts User.id (from JWT x-user-id header) and resolves Student.id internally.
//
// Phase 8.1: also selects studentBatch (batch/sport/coach) — a student can
// now have several fee records for the same month (one per sport), so the
// student-facing fee list needs to be able to label which sport each
// record belongs to. Only the fields needed for that label are selected —
// no student sub-object, since the caller already knows their own identity.

export async function getStudentFeesService(
  userId: number
): Promise<StudentFeeRecord[]> {

  const student = await prisma.student.findUnique({
    where:  { userId },
    select: { id: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  const studentId = student.id
  const window = compute3MonthWindow(new Date())

  // Build OR conditions for the 3-month window — handles year boundary
  const windowConditions = window.map(({ month, year }) => ({ month, year }))

  const rawFees = await prisma.feeRecord.findMany({
    where: {
      studentBatch: { studentId },
      OR: windowConditions,
    },
    select: {
      id:        true,
      month:     true,
      year:      true,
      amount:    true,
      dueDate:   true,
      status:    true,
      createdAt: true,
      studentBatch: {
        select: {
          batch: {
            select: {
              name: true,
              sport: { select: { name: true } },
              coach: { select: { fullName: true } },
            },
          },
        },
      },
      payments: {
        select: {
          id:     true,
          method: true,
          status: true,
          amount: true,
          paidAt: true,
          notes:  true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: [
      { year:  'desc' },
      { month: 'desc' },
    ],
  })

  return rawFees.map((fee) => {
    const { totalPaid, remainingBalance } = computeFeeBalance(fee.amount, fee.payments)
    return {
      id:           fee.id,
      month:        fee.month,
      year:         fee.year,
      amount:       fee.amount,
      dueDate:      fee.dueDate,
      createdAt:    fee.createdAt,
      payments:     fee.payments,
      studentBatch: fee.studentBatch,
      status:       resolveFeeStatus(fee.status, fee.dueDate),
      totalPaid,
      remainingBalance,
    }
  })
}

// ── safeLog ───────────────────────────────────────────────────────────────────
// Logging failures must never break any fee management operation.

async function safeLog(
  action:   string,
  details?: Record<string, unknown>,
  userId?:  number
): Promise<void> {
  try {
    await logger.admin(action, details, userId)
  } catch {
    // Intentionally swallowed.
  }
}