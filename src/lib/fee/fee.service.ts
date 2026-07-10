// src/lib/fee/fee.service.ts
// Fee management business logic â€” called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern â€” no FeeServiceError class.
// logger.admin() used for all fee management audit events via safeLog().
// Services return raw Prisma types â€” route handlers handle serialization.
// OVERDUE status is computed lazily at the service layer and never written to DB.
// PAID status is owned by Phase 3.3 (Payment Management) â€” never set here.

import { Prisma, FeeStatus } from '@prisma/client'
import { prisma }            from '@/lib/prisma'
import { logger }            from '@/lib/logger'
import { AppError, Errors }  from '@/lib/errors'
import type {
  GenerateFeeInput,
  ListFeesInput,
} from '@/lib/validators/fee'

// â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface FeeRecordSummary {
  id:        number
  month:     number
  year:      number
  amount:    Prisma.Decimal
  dueDate:   Date
  status:    FeeStatus          // resolved status â€” may differ from raw DB value
  createdAt: Date
  student: {
    id:       number
    fullName: string
    user: {
      username: string
    }
  }
}

export interface PaymentSummary {
  id:     number
  method: string
  status: string
  amount: Prisma.Decimal
  paidAt: Date | null
  notes:  string | null
}

export interface FeeRecordDetail {
  id:        number
  month:     number
  year:      number
  amount:    Prisma.Decimal
  dueDate:   Date
  status:    FeeStatus          // resolved status â€” may differ from raw DB value
  createdAt: Date
  updatedAt: Date
  student: {
    id:       number
    fullName: string
    user: {
      username: string
    }
  }
  payments: PaymentSummary[]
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
  // TEMPORARY (Phase 8) â€” always populated (empty array when none). Kept
  // separate from `skipped` so the admin can't mistake a real multi-sport
  // billing gap for routine housekeeping (inactive student/batch, already
  // billed this month). Remove once per-batch fee generation ships.
  blockedMultiBatch: {
    studentId:   number
    studentName: string
    batchCount:  number
  }[]
}

export interface StudentFeeRecord {
  id:        number
  month:     number
  year:      number
  amount:    Prisma.Decimal
  dueDate:   Date
  status:    FeeStatus          // resolved status â€” may differ from raw DB value
  createdAt: Date
  payments: PaymentSummary[]
}

// â”€â”€ resolveFeeStatus â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Single source of truth for OVERDUE computation.
// OVERDUE is never written to DB by Phase 3.2.
// A PENDING record past its dueDate is returned as OVERDUE in all API responses.
// PAID and WAIVED pass through unchanged.

export function resolveFeeStatus(status: FeeStatus, dueDate: Date): FeeStatus {
  if (status === FeeStatus.PENDING && dueDate < new Date()) {
    return FeeStatus.OVERDUE
  }
  return status
}

// â”€â”€ translateStatusFilter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Translates the API-level status filter into a Prisma-compatible where clause.
// OVERDUE cannot be filtered via a direct DB column â€” it maps to PENDING + dueDate < now.
// PENDING maps to PENDING + dueDate >= now (excludes overdue records).
// PAID and WAIVED map directly to their DB values.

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

// â”€â”€ compute3MonthWindow â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Returns current month + previous 2 months as (month, year) pairs.
// Handles year boundary correctly â€” e.g. February 2027 â†’ Dec 2026, Jan 2027, Feb 2027.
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

// â”€â”€ generateFeesService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Generates FeeRecord rows for all eligible students for the given month + year.
//
// Eligibility criteria (all must be true):
//   1. User.status = ACTIVE
//   2. StudentBatch.isActive = true
//   3. StudentBatch â†’ Batch.isActive = true
//   4. No existing FeeRecord for (studentId, month, year)
//   5. Exactly one active StudentBatch â€” see blockedMultiBatch below
//
// Amount is snapshotted from Batch.monthlyFee at generation time.
// dueDate is set to the last moment of the last day of the fee month.
// Duplicate protection: createMany with skipDuplicates as final safety net.
// Students failing eligibility criteria 1-3 are silently skipped (counted
// in skipped). Students failing criterion 5 (multi-batch) are NOT silently
// skipped â€” they are collected into blockedMultiBatch and surfaced
// explicitly, since this represents a real billing gap, not routine
// ineligibility. See FeeGenerationResult for details.

export async function generateFeesService(
  input:       GenerateFeeInput,
  adminUserId: number
): Promise<FeeGenerationResult> {

  const { month, year } = input

  // Last day of the fee month at 23:59:59.999 UTC
  // new Date(year, month, 0) â†’ day 0 of next month = last day of fee month
  const dueDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))

  // 1. Fetch all active students with an active StudentBatch â†’ active Batch
  const eligibleStudents = await prisma.student.findMany({
    where: {
      user: {
        status: 'ACTIVE',
      },
      studentBatches: {
        some: {
          isActive: true,
          batch: {
            isActive: true,
          },
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      studentBatches: {
        where: {
          isActive: true,
          batch: {
            isActive: true,
          },
        },
        select: {
          batch: {
            select: {
              monthlyFee: true,
            },
          },
        },
        // TEMPORARY (Phase 8): take: 1 removed. FeeRecord has no batchId
        // yet, so a student with more than one active batch can't be
        // billed correctly this cycle â€” see the blockedMultiBatch branch
        // below instead of guessing which one batch to charge.
      },
    },
  })

  const total = eligibleStudents.length

  if (total === 0) {
    throw new AppError(
      'No eligible students found for fee generation',
      404,
      'NOT_FOUND'
    )
  }

  // 2. Find students who already have a fee record for this month + year
  const existingRecords = await prisma.feeRecord.findMany({
    where: {
      month,
      year,
      studentId: { in: eligibleStudents.map((s) => s.id) },
    },
    select: { studentId: true },
  })

  const existingStudentIds = new Set(existingRecords.map((r) => r.studentId))

  // 3. Build create payloads for students without an existing record
  const toCreate: Prisma.FeeRecordCreateManyInput[] = []
  const blockedMultiBatch: FeeGenerationResult['blockedMultiBatch'] = []

  for (const student of eligibleStudents) {
    if (existingStudentIds.has(student.id)) {
      continue
    }

    // TEMPORARY (Phase 8): FeeRecord's unique constraint is
    // (studentId, month, year), with no batchId â€” a student enrolled in
    // more than one active batch cannot be correctly billed under this
    // schema without either under-billing (charging for only one sport)
    // or violating the constraint (a second record for the same month).
    // Rather than guess, this case is blocked and surfaced explicitly to
    // the admin instead of silently skipped. Remove once per-batch fee
    // generation (FeeRecord.batchId + widened unique constraint) ships.
    if (student.studentBatches.length > 1) {
      blockedMultiBatch.push({
        studentId: student.id,
        studentName: student.fullName,
        batchCount: student.studentBatches.length,
      })
      continue
    }

    // studentBatches filtered to active + active batch above â€” take first
    const batch = student.studentBatches[0]?.batch
    if (!batch) {
      // Guard: no active batch resolved despite query filter â€” skip silently
      continue
    }

    toCreate.push({
      studentId: student.id,
      month,
      year,
      amount:  batch.monthlyFee,
      dueDate,
      status:  FeeStatus.PENDING,
    })
  }

  const skipped   = total - toCreate.length - blockedMultiBatch.length
  const generated = toCreate.length

  // 4. Bulk insert with skipDuplicates as final safety net against race conditions
  if (toCreate.length > 0) {
    await prisma.feeRecord.createMany({
      data:          toCreate,
      skipDuplicates: true,
    })
  }

  await safeLog('FEE_GENERATED', {
    month,
    year,
    generated,
    skipped,
    total,
    blockedMultiBatch,
  }, adminUserId)

  return { month, year, generated, skipped, total, blockedMultiBatch }
}

// â”€â”€ listFeesService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Returns paginated fee records for admin view.
// Supports filtering by studentId, month, year, and status.
// OVERDUE filter is translated to { status: PENDING, dueDate: { lt: now } }.
// PENDING filter is translated to { status: PENDING, dueDate: { gte: now } }.
// All returned records have their status resolved before returning.

export async function listFeesService(
  input: ListFeesInput
): Promise<ListFeesResult> {

  const { page, limit, studentId, month, year, status } = input
  const skip = (page - 1) * limit

  const where: Prisma.FeeRecordWhereInput = {}

  if (studentId !== undefined) {
    where.studentId = studentId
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
        student: {
          select: {
            id:       true,
            fullName: true,
            user: {
              select: {
                username: true,
              },
            },
          },
        },
      },
      orderBy: [
        { year:  'desc' },
        { month: 'desc' },
        { student: { fullName: 'asc' } },
      ],
      skip,
      take: limit,
    }),
    prisma.feeRecord.count({ where }),
  ])

  const fees: FeeRecordSummary[] = rawFees.map((fee) => ({
    ...fee,
    status: resolveFeeStatus(fee.status, fee.dueDate),
  }))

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

// â”€â”€ getFeeService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Returns full fee record detail including payment history.
// Razorpay internal fields (orderId, paymentId, signature) are excluded â€”
// those are Phase 3.3 concerns.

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
      student: {
        select: {
          id:       true,
          fullName: true,
          user: {
            select: {
              username: true,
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
  })

  if (!raw) {
    throw Errors.NOT_FOUND('Fee record')
  }

  return {
    ...raw,
    status: resolveFeeStatus(raw.status, raw.dueDate),
  }
}

// â”€â”€ waiveFeeService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Sets FeeRecord.status = WAIVED for PENDING or OVERDUE records.
// PAID records cannot be waived â€” payment already processed.
// WAIVED records cannot be waived again.
// OVERDUE is checked via lazy resolution â€” DB value is PENDING with dueDate < now.

export async function waiveFeeService(
  feeRecordId: number,
  adminUserId: number
): Promise<FeeRecordDetail> {

  // 1. Fetch current record
  const existing = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:       true,
      status:   true,
      dueDate:  true,
      studentId: true,
      month:    true,
      year:     true,
    },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Resolve actual status (catches lazy OVERDUE)
  const resolvedStatus = resolveFeeStatus(existing.status, existing.dueDate)

  // 3. Guard: cannot waive a PAID record
  if (resolvedStatus === FeeStatus.PAID) {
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

  // 5. resolvedStatus is PENDING or OVERDUE â€” both are waivable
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
      student: {
        select: {
          id:       true,
          fullName: true,
          user: {
            select: {
              username: true,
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
  })

  await safeLog('FEE_WAIVED', {
    feeRecordId,
    studentId: existing.studentId,
    month:     existing.month,
    year:      existing.year,
  }, adminUserId)

  // WAIVED is a DB-written value â€” no lazy resolution needed here
  return { ...updated, status: FeeStatus.WAIVED }
}

// â”€â”€ deleteFeeService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Hard-deletes a fee record.
// Allowed ONLY when resolved status = PENDING (not yet overdue).
// PAID, WAIVED, and OVERDUE records cannot be deleted.
// "Admin may delete pending dues manually" â€” FINAL_REQUIREMENTS.
// OVERDUE is excluded because an overdue record is no longer a "pending due"
// in the clean sense â€” it represents a lapsed obligation.

export async function deleteFeeService(
  feeRecordId: number,
  adminUserId: number
): Promise<{ feeRecordId: number }> {

  // 1. Fetch current record
  const existing = await prisma.feeRecord.findUnique({
    where:  { id: feeRecordId },
    select: {
      id:        true,
      status:    true,
      dueDate:   true,
      studentId: true,
      month:     true,
      year:      true,
    },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Fee record')
  }

  // 2. Resolve actual status â€” lazy OVERDUE check
  const resolvedStatus = resolveFeeStatus(existing.status, existing.dueDate)

  // 3. Only truly PENDING records (not overdue, not paid, not waived) may be deleted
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
    studentId: existing.studentId,
    month:     existing.month,
    year:      existing.year,
  }, adminUserId)

  return { feeRecordId }
}

// â”€â”€ getStudentFeesService â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Returns the authenticated student's fee records for the current month
// and the previous 2 months.
// Year boundary is handled correctly â€” e.g. Feb 2027 includes Dec 2026.
// All records have their status resolved (lazy OVERDUE applied).
// Accepts User.id (from JWT x-user-id header) and resolves Student.id internally.
// Matches coach module pattern â€” identity resolution inside service, not in route.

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

  // Build OR conditions for the 3-month window â€” handles year boundary
  const windowConditions = window.map(({ month, year }) => ({ month, year }))

  const rawFees = await prisma.feeRecord.findMany({
    where: {
      studentId,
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

  return rawFees.map((fee) => ({
    ...fee,
    status: resolveFeeStatus(fee.status, fee.dueDate),
  }))
}

// â”€â”€ safeLog â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
