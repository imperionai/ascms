// src/lib/registration/registration.service.ts
// Registration business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Mirrors src/lib/auth/auth.service.ts structure exactly.
//
// Phase 8.1: a registration now selects one or more sports, each with
// exactly one batch, stored as RegistrationBatchSelection rows instead of
// a singular sportId/batchId on RegistrationRequest itself.
// Phase 8 refinement: approval supports a replacement-batch workflow —
// if a selected batch is no longer available, the admin can resubmit
// approval with a corrected batchSelections list instead of being forced
// to reject the whole registration.

import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { buildFeeRecordCreateData } from '@/lib/fee/fee.service'
import { logger } from '@/lib/logger'
import { hashPassword } from '@/lib/auth/password'
import type {
  RegistrationRequestInput,
  ListRegistrationsInput,
} from '@/lib/validators/registration'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RegistrationRequestMeta {
  ipAddress?: string
  userAgent?: string
}

export interface SubmitRegistrationResult {
  id: number
  username: string
}

export interface ApproveRegistrationResult {
  registrationRequestId: number
  userId: number
  studentId: number
  username: string
  feeRecordsCreated: number
}

export interface BatchSelectionInput {
  sportId: number
  batchId: number
}

export interface UnavailableBatchInfo {
  sportId: number
  sportName: string
  batchId: number
  batchName: string
  reason: string
}

export interface ListRegistrationsResult {
  registrations: {
    id: number
    username: string
    fullName: string
    gender: string
    phone: string
    status: string
    rejectionReason: string | null
    createdAt: Date
    selectedBatches: {
      batch: {
        id: number
        name: string
        sport: { id: number; name: string }
      }
    }[]
  }[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// ── RegistrationServiceError ──────────────────────────────────────────────────

export class RegistrationServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = 'RegistrationServiceError'
  }
}

// ── BatchUnavailableError ──────────────────────────────────────────────────────
// Thrown at approval time when one or more selected batches fail
// revalidation and no (or an insufficient) replacement was supplied.
// Carries structured data so the route can return it in the response body
// for the frontend to render a replacement-selector UI — not just a
// plain error string.

export class BatchUnavailableError extends RegistrationServiceError {
  constructor(public unavailableBatches: UnavailableBatchInfo[]) {
    super('One or more selected batches are no longer available', 409)
    this.name = 'BatchUnavailableError'
  }
}

// ── validateSport ─────────────────────────────────────────────────────────────

async function validateSport(sportId: number): Promise<void> {
  const sport = await prisma.sport.findUnique({
    where: { id: sportId },
    select: { id: true, isActive: true },
  })

  if (!sport) {
    throw new RegistrationServiceError('Sport not found', 404)
  }

  if (!sport.isActive) {
    throw new RegistrationServiceError(
      'This sport is not currently active',
      400
    )
  }
}

// ── validateBatch ─────────────────────────────────────────────────────────────

async function validateBatch(batchId: number, sportId: number): Promise<void> {
  const batch = await prisma.batch.findUnique({
    where: { id: batchId },
    select: {
      id: true,
      sportId: true,
      isActive: true,
      maxCapacity: true,
      currentCount: true,
    },
  })

  if (!batch) {
    throw new RegistrationServiceError('Batch not found', 404)
  }

  if (batch.sportId !== sportId) {
    throw new RegistrationServiceError(
      'Selected batch does not belong to the selected sport',
      400
    )
  }

  if (!batch.isActive) {
    throw new RegistrationServiceError(
      'This batch is not currently accepting registrations',
      400
    )
  }

  if (batch.currentCount >= batch.maxCapacity) {
    throw new RegistrationServiceError('Batch is Full', 400)
  }
}

// ── validateUsername ──────────────────────────────────────────────────────────
// excludeRegistrationRequestId is only ever passed by approveRegistrationService's
// Stage 2 recheck -- the request being approved is itself a PENDING row matching
// its own username, which is not a real conflict. submitRegistrationService never
// passes this argument, so its behavior (any PENDING match = conflict) is unchanged.

async function validateUsername(
  username: string,
  excludeRegistrationRequestId?: number,
): Promise<void> {
  const existingUser = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  })

  if (existingUser) {
    throw new RegistrationServiceError(
      'This username is already taken',
      409
    )
  }

  const pendingRequest = await prisma.registrationRequest.findFirst({
    where: {
      username,
      status: 'PENDING',
      ...(excludeRegistrationRequestId !== undefined && {
        id: { not: excludeRegistrationRequestId },
      }),
    },
    select: { id: true },
  })

  if (pendingRequest) {
    throw new RegistrationServiceError(
      'This username is already reserved by a pending registration',
      409
    )
  }
}

// ── submitRegistrationService ─────────────────────────────────────────────────

export async function submitRegistrationService(
  input: RegistrationRequestInput,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  meta: RegistrationRequestMeta
): Promise<SubmitRegistrationResult> {

  const username = input.username

  // 1. Validate every selected sport + its batch
  for (const selection of input.sportBatches) {
    await validateSport(selection.sportId)
    await validateBatch(selection.batchId, selection.sportId)
  }

  // 2. Validate username
  await validateUsername(username)

  // 3. Hash the student-chosen password immediately.
  //    Only the hash is ever persisted — plaintext never touches the database
  //    or any log line.
  const passwordHash = await hashPassword(input.password)

  // 4. Create the registration request and its batch selections together —
  //    a single transaction so a failure partway through can't leave a
  //    request with only some of its selections recorded.
  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.registrationRequest.create({
      data: {
        username,
        fullName: input.fullName.trim(),
        gender: input.gender,
        phone: input.phone,
        address: input.address?.trim() ?? null,
        guardianName: input.guardianName?.trim() ?? null,
        guardianPhone: input.guardianPhone ?? null,
        passwordHash,
        status: 'PENDING',
      },
      select: {
        id: true,
        username: true,
      },
    })

    await tx.registrationBatchSelection.createMany({
      data: input.sportBatches.map((selection) => ({
        registrationRequestId: created.id,
        batchId: selection.batchId,
      })),
    })

    return created
  })

  // 5. Audit log — failure must never break submission
  await safeLog('REGISTRATION_REQUEST_SUBMITTED', {
    registrationRequestId: request.id,
    username,
    sportBatches: input.sportBatches,
  })

  return {
    id: request.id,
    username: request.username,
  }
}

// ── approveRegistrationService ────────────────────────────────────────────────

export async function approveRegistrationService(
  registrationRequestId: number,
  adminUserId: number,
  finalBatchSelections?: BatchSelectionInput[],
): Promise<ApproveRegistrationResult> {

  // 1. Fetch registration request + its originally selected batches
  const request = await prisma.registrationRequest.findUnique({
    where: { id: registrationRequestId },
    select: {
      id: true,
      status: true,
      username: true,
      fullName: true,
      gender: true,
      phone: true,
      address: true,
      guardianName: true,
      guardianPhone: true,
      passwordHash: true,
      selectedBatches: {
        select: {
          batchId: true,
          batch: {
            select: { sportId: true },
          },
        },
      },
    },
  })

  if (!request) {
    throw new RegistrationServiceError('Registration request not found', 404)
  }

  // 2. Must be PENDING
  if (request.status !== 'PENDING') {
    throw new RegistrationServiceError(
      `Registration request has already been ${request.status.toLowerCase()}`,
      409
    )
  }

  // 3. Recheck username — Stage 2 (excludes this request's own PENDING row,
  //    since matching itself is not a real conflict)
  await validateUsername(request.username, registrationRequestId)

  // 4. Resolve the pairs to validate — either the admin's submitted final
  //    list (after a replacement), or the original selections unchanged.
  const originalPairs = request.selectedBatches.map((sb) => ({
    sportId: sb.batch.sportId,
    batchId: sb.batchId,
  }))

  const pairsToValidate = finalBatchSelections ?? originalPairs

  // 5. Integrity guard — the resolved set of sports must be an EXACT match
  //    to what was originally registered. A replacement batch may differ,
  //    but the set of sports being approved may not silently change.
  const originalSportIds = new Set(originalPairs.map((p) => p.sportId))
  const resolvedSportIds = new Set(pairsToValidate.map((p) => p.sportId))

  const sportsMatch =
    originalSportIds.size === resolvedSportIds.size &&
    [...originalSportIds].every((id) => resolvedSportIds.has(id))

  if (!sportsMatch) {
    throw new RegistrationServiceError(
      'Submitted batch selections do not match the sports originally requested',
      400
    )
  }

  // 6. Revalidate every (sportId, batchId) pair — batch exists, belongs to
  //    the claimed sport, batch active, sport active, capacity available.
  //    ALL pairs are checked before any write — nothing is approved partially.
  // Phase 8.1 Task 2: monthlyFee is captured here (validatedBatches) so the
  // joining-month FeeRecord created in the transaction below doesn't need
  // a second query per batch.
  const unavailableBatches: UnavailableBatchInfo[] = []
  const validatedBatches: { batchId: number; monthlyFee: Prisma.Decimal }[] = []

  for (const pair of pairsToValidate) {
    const batch = await prisma.batch.findUnique({
      where: { id: pair.batchId },
      select: {
        id: true,
        name: true,
        sportId: true,
        isActive: true,
        maxCapacity: true,
        currentCount: true,
        monthlyFee: true,
        sport: { select: { name: true, isActive: true } },
      },
    })

    if (!batch) {
      unavailableBatches.push({
        sportId: pair.sportId,
        sportName: '(unknown)',
        batchId: pair.batchId,
        batchName: '(unknown)',
        reason: 'This batch no longer exists',
      })
      continue
    }

    if (batch.sportId !== pair.sportId) {
      unavailableBatches.push({
        sportId: pair.sportId,
        sportName: batch.sport.name,
        batchId: batch.id,
        batchName: batch.name,
        reason: 'This batch does not belong to the selected sport',
      })
      continue
    }

    if (!batch.sport.isActive) {
      unavailableBatches.push({
        sportId: pair.sportId,
        sportName: batch.sport.name,
        batchId: batch.id,
        batchName: batch.name,
        reason: 'This sport is no longer active',
      })
      continue
    }

    if (!batch.isActive) {
      unavailableBatches.push({
        sportId: pair.sportId,
        sportName: batch.sport.name,
        batchId: batch.id,
        batchName: batch.name,
        reason: 'This batch is no longer active',
      })
      continue
    }

    if (batch.currentCount >= batch.maxCapacity) {
      unavailableBatches.push({
        sportId: pair.sportId,
        sportName: batch.sport.name,
        batchId: batch.id,
        batchName: batch.name,
        reason: 'This batch is now full',
      })
      continue
    }

    validatedBatches.push({ batchId: batch.id, monthlyFee: batch.monthlyFee })
  }

  if (unavailableBatches.length > 0) {
    throw new BatchUnavailableError(unavailableBatches)
  }

  // 7. Use the password hash captured at submission time.
  //    The student chose this password themselves — the admin never sees it,
  //    and it is never re-derived from phone or any other field.
  const { passwordHash } = request

  // 8. All DB writes in one interactive transaction
  const txResult = await prisma.$transaction(async (tx) => {

    // 8a. Create User
    const newUser = await tx.user.create({
      data: {
        username: request.username,
        passwordHash,
        role: 'STUDENT',
        status: 'ACTIVE',
        email: null,
      },
      select: { id: true, username: true },
    })

    // 8b. Create Student
    const newStudent = await tx.student.create({
      data: {
        userId: newUser.id,
        fullName: request.fullName,
        gender: request.gender,
        phone: request.phone,
        address: request.address ?? null,
        guardianName: request.guardianName ?? null,
        guardianPhone: request.guardianPhone ?? null,
      },
      select: { id: true },
    })

    // 8c. Create one StudentBatch per resolved batch selection, increment
    //     each batch's currentCount, and create one joining-month FeeRecord
    //     per StudentBatch — Phase 8.1 Task 2: no manual Generate Fees
    //     required for the joining month, for single- or multi-sport
    //     registrations alike. buildFeeRecordCreateData (fee.service.ts)
    //     is the same single source of truth generateFeesService uses for
    //     amount/dueDate/status — not a parallel implementation.
    const now = new Date()
    const joiningMonth = now.getMonth() + 1
    const joiningYear  = now.getFullYear()

    let feeRecordsCreated = 0

    for (const validated of validatedBatches) {
      const studentBatch = await tx.studentBatch.create({
        data: {
          studentId: newStudent.id,
          batchId: validated.batchId,
        },
        select: { id: true },
      })

      await tx.batch.update({
        where: { id: validated.batchId },
        data: { currentCount: { increment: 1 } },
      })

      await tx.feeRecord.create({
        data: buildFeeRecordCreateData(
          studentBatch.id,
          validated.monthlyFee,
          joiningMonth,
          joiningYear
        ),
      })

      feeRecordsCreated += 1
    }

    // 8d. Mark registration request APPROVED
    await tx.registrationRequest.update({
      where: { id: registrationRequestId },
      data: {
        status: 'APPROVED',
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
      },
    })

    return { newUser, newStudent, feeRecordsCreated }
  })

  // 9. Audit log — failure must never break approval
  await safeLog('REGISTRATION_APPROVED', {
    registrationRequestId,
    userId: txResult.newUser.id,
    studentId: txResult.newStudent.id,
    username: request.username,
    batchSelections: pairsToValidate,
    feeRecordsCreated: txResult.feeRecordsCreated,
  }, adminUserId)

  return {
    registrationRequestId,
    userId: txResult.newUser.id,
    studentId: txResult.newStudent.id,
    username: request.username,
    feeRecordsCreated: txResult.feeRecordsCreated,
  }
}

// ── rejectRegistrationService ─────────────────────────────────────────────────

export async function rejectRegistrationService(
  registrationRequestId: number,
  adminUserId: number,
  rejectionReason: string
): Promise<{ registrationRequestId: number }> {

  // 1. Fetch registration request
  const request = await prisma.registrationRequest.findUnique({
    where: { id: registrationRequestId },
    select: { id: true, status: true, username: true },
  })

  if (!request) {
    throw new RegistrationServiceError('Registration request not found', 404)
  }

  // 2. Must be PENDING
  if (request.status !== 'PENDING') {
    throw new RegistrationServiceError(
      `Registration request has already been ${request.status.toLowerCase()}`,
      409
    )
  }

  // 3. Single write — no transaction needed
  await prisma.registrationRequest.update({
    where: { id: registrationRequestId },
    data: {
      status: 'REJECTED',
      reviewedBy: adminUserId,
      reviewedAt: new Date(),
      rejectionReason: rejectionReason.trim(),
    },
  })

  // 4. Audit log — failure must never break rejection
  await safeLog('REGISTRATION_REJECTED', {
    registrationRequestId,
    username: request.username,
    rejectionReason,
  }, adminUserId)

  return { registrationRequestId }
}

// ── listRegistrationsService ──────────────────────────────────────────────────

export async function listRegistrationsService(
  input: ListRegistrationsInput
): Promise<ListRegistrationsResult> {

  const { page, limit, status } = input
  const skip = (page - 1) * limit

  // Build where clause — status filter is optional
  const where = status ? { status } : {}

  // Fetch registrations and total count in one round trip
  const [registrations, total] = await prisma.$transaction([
    prisma.registrationRequest.findMany({
      where,
      select: {
        id: true,
        username: true,
        fullName: true,
        gender: true,
        phone: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
        selectedBatches: {
          select: {
            batch: {
              select: {
                id: true,
                name: true,
                sport: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.registrationRequest.count({ where }),
  ])

  return {
    registrations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── safeLog ───────────────────────────────────────────────────────────────────

async function safeLog(
  action: string,
  details?: Record<string, unknown>,
  userId?: number
): Promise<void> {
  try {
    await logger.registration(action, details, userId)
  } catch {
    // Intentionally swallowed.
    // A logging failure must never cause a registration operation to fail.
  }
}