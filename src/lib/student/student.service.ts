// src/lib/student/student.service.ts
// Student management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern (not a custom service error class).
// logger.admin() used for all student management audit events.

import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { AppError, Errors }  from '@/lib/errors'
import { Prisma }             from '@prisma/client'
import { buildStudentSearchFilter } from '@/lib/search'
import { hashPassword } from '@/lib/auth/password'
import type {
  ListStudentsInput,
  UpdateStudentInput,
  StudentStatusInput,
  BatchTransferInput,
  AssignBatchInput,
  DeactivateSportInput,
} from '@/lib/validators/student'
import type { ResetPasswordInput } from '@/lib/validators/password'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface StudentSummary {
  id:          number
  fullName:    string
  gender:      string
  phone:       string
  address:     string | null
  joiningDate: Date
  user: {
    id:       number
    username: string
    status:   string
  }
  studentBatches: {
    id:       number
    isActive: boolean
    joinedAt: Date
    batch: {
      id:   number
      name: string
      sport: {
        id:   number
        name: string
      }
    }
  }[]
}

export interface StudentDetail {
  id:            number
  fullName:      string
  gender:        string
  phone:         string
  address:       string | null
  guardianName:  string | null
  guardianPhone: string | null
  joiningDate:   Date
  updatedAt:     Date
  user: {
    id:       number
    username: string
    status:   string
  }
  studentBatches: {
    id:                 number
    isActive:           boolean
    joinedAt:            Date
    leftAt:              Date | null
    deactivationReason:  string | null
    deactivatedAt:       Date | null
    batch: {
      id:   number
      name: string
      sport: {
        id:   number
        name: string
      }
      coach: {
        id:       number
        fullName: string
      }
    }
  }[]
}

export interface ListStudentsResult {
  students: StudentSummary[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

export interface ResetStudentPasswordResult {
  studentId: number
}

// ── listStudentsService ───────────────────────────────────────────────────────

export async function listStudentsService(
  input: ListStudentsInput
): Promise<ListStudentsResult> {

  const { page, limit, status, search, sportId, batchId } = input
  const skip = (page - 1) * limit

  // Build where clause. Phase 8.1 Batch 8c: sportId/batchId join through
  // studentBatches -- restricted to isActive: true, so the filter reflects
  // a student's CURRENT enrollment, not historical ones. Uses the shared
  // buildStudentSearchFilter (src/lib/search.ts) instead of a hand-rolled
  // OR clause -- one definition, shared with Fees/Payments/Receipts.
  const conditions: Prisma.StudentWhereInput[] = []

  if (status) {
    conditions.push({ user: { status } })
  }

  if (search) {
    conditions.push(buildStudentSearchFilter(search))
  }

  if (sportId !== undefined || batchId !== undefined) {
    const studentBatchWhere: Prisma.StudentBatchWhereInput = { isActive: true }
    if (batchId !== undefined) studentBatchWhere.batchId = batchId
    if (sportId !== undefined) studentBatchWhere.batch = { sportId }
    conditions.push({ studentBatches: { some: studentBatchWhere } })
  }

  const where: Prisma.StudentWhereInput = conditions.length > 0 ? { AND: conditions } : {}

  const select = {
    id:          true,
    fullName:    true,
    gender:      true,
    phone:       true,
    address:     true,
    joiningDate: true,
    user: {
      select: {
        id:       true,
        username: true,
        status:   true,
      },
    },
    studentBatches: {
      where:  { isActive: true },
      select: {
        id:       true,
        isActive: true,
        joinedAt: true,
        batch: {
          select: {
            id:   true,
            name: true,
            sport: {
              select: {
                id:   true,
                name: true,
              },
            },
          },
        },
      },
    },
  }

  const [students, total] = await prisma.$transaction([
    prisma.student.findMany({
      where,
      select,
      orderBy: { fullName: 'asc' },
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ])

  return {
    students,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getStudentService ─────────────────────────────────────────────────────────
// Returns all studentBatches (active + inactive) for full history.
// Route handler derives activeBatches and batchHistory from the array.

export async function getStudentService(
  studentId: number
): Promise<StudentDetail> {

  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: {
      id:            true,
      fullName:      true,
      gender:        true,
      phone:         true,
      address:       true,
      guardianName:  true,
      guardianPhone: true,
      joiningDate:   true,
      updatedAt:     true,
      user: {
        select: {
          id:       true,
          username: true,
          status:   true,
        },
      },
      studentBatches: {
        select: {
          id:                 true,
          isActive:           true,
          joinedAt:           true,
          leftAt:             true,
          deactivationReason: true,
          deactivatedAt:      true,
          batch: {
            select: {
              id:   true,
              name: true,
              sport: {
                select: {
                  id:   true,
                  name: true,
                },
              },
              coach: {
                select: {
                  id:       true,
                  fullName: true,
                },
              },
            },
          },
        },
        orderBy: { joinedAt: 'desc' },
      },
    },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  return student
}

// ── updateStudentService ──────────────────────────────────────────────────────

export async function updateStudentService(
  studentId: number,
  input: UpdateStudentInput,
  adminUserId: number
): Promise<StudentDetail> {

  // Confirm student exists
  const existing = await prisma.student.findUnique({
    where:  { id: studentId },
    select: { id: true, fullName: true },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Student')
  }

  const updated = await prisma.student.update({
    where: { id: studentId },
    data: {
      ...(input.fullName      !== undefined && { fullName:      input.fullName.trim() }),
      ...(input.phone         !== undefined && { phone:         input.phone }),
      ...(input.address       !== undefined && { address:       input.address?.trim() ?? null }),
      ...(input.guardianName  !== undefined && { guardianName:  input.guardianName?.trim() ?? null }),
      ...(input.guardianPhone !== undefined && { guardianPhone: input.guardianPhone ?? null }),
    },
    select: {
      id:            true,
      fullName:      true,
      gender:        true,
      phone:         true,
      address:       true,
      guardianName:  true,
      guardianPhone: true,
      joiningDate:   true,
      updatedAt:     true,
      user: {
        select: {
          id:       true,
          username: true,
          status:   true,
        },
      },
      studentBatches: {
        where:  { isActive: true },
        select: {
          id:                 true,
          isActive:           true,
          joinedAt:           true,
          leftAt:             true,
          deactivationReason: true,
          deactivatedAt:      true,
          batch: {
            select: {
              id:   true,
              name: true,
              sport: {
                select: {
                  id:   true,
                  name: true,
                },
              },
              coach: {
                select: {
                  id:       true,
                  fullName: true,
                },
              },
            },
          },
        },
      },
    },
  })

  await safeLog('STUDENT_UPDATED', {
    studentId,
    updatedFields: Object.keys(input),
  }, adminUserId)

  return updated
}

// ── updateStudentStatusService ────────────────────────────────────────────────
// Deactivates or reactivates a student by updating User.status.
// Does NOT touch StudentBatch or FeeRecord.
// Inactive months must NOT generate pending fees — enforced at fee generation
// time, not here.

export async function updateStudentStatusService(
  studentId: number,
  input: StudentStatusInput,
  adminUserId: number
): Promise<{ studentId: number; status: string }> {

  // Confirm student exists and get userId
  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: {
      id:     true,
      userId: true,
      user:   { select: { status: true } },
    },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  // No-op if already in requested status
  if (student.user.status === input.status) {
    throw new AppError(
      `Student is already ${input.status.toLowerCase()}`,
      409,
      'ALREADY_EXISTS'
    )
  }

  await prisma.user.update({
    where: { id: student.userId },
    data:  { status: input.status },
  })

  const action = input.status === 'ACTIVE'
    ? 'STUDENT_REACTIVATED'
    : 'STUDENT_DEACTIVATED'

  await safeLog(action, { studentId, status: input.status }, adminUserId)

  return { studentId, status: input.status }
}

// ── resetStudentPasswordService ───────────────────────────────────────────────
// Admin-only. Sets a new password for an existing student.
// The old password is never read, returned, or logged — only the new hash
// is ever persisted. Mirrors resetCoachPasswordService exactly.
//
// Session note: this architecture is JWT-only (no session table — see
// auth.service.ts). Resetting the password hash here affects future logins
// only. It does NOT invalidate any already-issued access token (valid until
// its 15-minute expiry) or refresh token (valid until its 7-day expiry),
// since refreshService only re-checks User.status, not passwordHash. If
// immediate session invalidation on password reset is required later, it
// would need either a session/token-denylist table or a passwordChangedAt
// timestamp checked during refresh — out of scope for this batch.

export async function resetStudentPasswordService(
  studentId: number,
  input: ResetPasswordInput,
  adminUserId: number
): Promise<ResetStudentPasswordResult> {

  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: { id: true, userId: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  const passwordHash = await hashPassword(input.password)

  await prisma.user.update({
    where: { id: student.userId },
    data:  { passwordHash },
  })

  await safeLog('STUDENT_PASSWORD_RESET', { studentId }, adminUserId)

  return { studentId }
}

// ── transferStudentBatchService ───────────────────────────────────────────────
// Transfers ONE specific active sport/batch assignment (fromBatchId) to a
// new batch (toBatchId). A student can hold several active assignments at
// once (multi-sport), so the caller must say which one to move — this no
// longer picks studentBatches[0].
//
// If the student has a prior (now-inactive) StudentBatch row for the exact
// target batch — e.g. they left it once before and are being moved back —
// that row is reactivated instead of inserting a new one, since
// @@unique([studentId, batchId]) forbids a second row for the same pair.

export async function transferStudentBatchService(
  studentId: number,
  input: BatchTransferInput,
  adminUserId: number
): Promise<{ studentId: number; fromBatchId: number; toBatchId: number }> {

  const { fromBatchId, toBatchId } = input

  if (fromBatchId === toBatchId) {
    throw new AppError(
      'Cannot transfer to the same batch',
      409,
      'ALREADY_EXISTS'
    )
  }

  // 1. Confirm student has an active assignment to fromBatchId
  const currentAssignment = await prisma.studentBatch.findFirst({
    where:  { studentId, batchId: fromBatchId, isActive: true },
    select: { id: true },
  })

  if (!currentAssignment) {
    throw new AppError(
      'Student does not have an active assignment to the source batch',
      400,
      'VALIDATION_ERROR'
    )
  }

  // 2. Confirm target batch exists, belongs to active sport, is active, has capacity
  const newBatch = await prisma.batch.findUnique({
    where:  { id: toBatchId },
    select: {
      id:           true,
      isActive:     true,
      maxCapacity:  true,
      currentCount: true,
      sport: {
        select: { isActive: true },
      },
    },
  })

  if (!newBatch) {
    throw Errors.NOT_FOUND('Batch')
  }

  if (!newBatch.sport.isActive) {
    throw new AppError(
      'Target batch belongs to an inactive sport',
      400,
      'VALIDATION_ERROR'
    )
  }

  if (!newBatch.isActive) {
    throw new AppError(
      'Target batch is not currently accepting students',
      400,
      'VALIDATION_ERROR'
    )
  }

  if (newBatch.currentCount >= newBatch.maxCapacity) {
    throw Errors.BATCH_FULL()
  }

  // 3. Check for a pre-existing (inactive) row for this exact studentId+toBatchId
  //    pair — reactivate rather than create, to respect the unique constraint.
  const existingInactiveTarget = await prisma.studentBatch.findUnique({
    where:  { studentId_batchId: { studentId, batchId: toBatchId } },
    select: { id: true },
  })

  // 4. Execute transfer in a single transaction
  await prisma.$transaction(async (tx) => {

    await tx.studentBatch.update({
      where: { id: currentAssignment.id },
      data: {
        isActive: false,
        leftAt:   new Date(),
      },
    })

    if (existingInactiveTarget) {
      await tx.studentBatch.update({
        where: { id: existingInactiveTarget.id },
        data: {
          isActive:           true,
          joinedAt:           new Date(),
          leftAt:             null,
          deactivationReason: null,
          deactivatedAt:      null,
          deactivatedBy:      null,
        },
      })
    } else {
      await tx.studentBatch.create({
        data: { studentId, batchId: toBatchId },
      })
    }

    await tx.batch.update({
      where: { id: fromBatchId },
      data:  { currentCount: { decrement: 1 } },
    })

    await tx.batch.update({
      where: { id: toBatchId },
      data:  { currentCount: { increment: 1 } },
    })
  })

  await safeLog('STUDENT_BATCH_TRANSFERRED', {
    studentId,
    fromBatchId,
    toBatchId,
  }, adminUserId)

  return { studentId, fromBatchId, toBatchId }
}

// ── assignStudentBatchService ─────────────────────────────────────────────────
// Assigns a student to an ADDITIONAL sport/batch they are not currently
// enrolled in. Purely additive — does not touch any existing active
// assignment. If the student has a prior (inactive) row for this exact
// batch, it is reactivated rather than duplicated (unique constraint).

export async function assignStudentBatchService(
  studentId: number,
  input: AssignBatchInput,
  adminUserId: number
): Promise<{ studentId: number; batchId: number }> {

  const { batchId } = input

  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: { id: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  const batch = await prisma.batch.findUnique({
    where:  { id: batchId },
    select: {
      id:           true,
      isActive:     true,
      maxCapacity:  true,
      currentCount: true,
      sport: {
        select: { isActive: true },
      },
    },
  })

  if (!batch) {
    throw Errors.NOT_FOUND('Batch')
  }

  if (!batch.sport.isActive) {
    throw new AppError(
      'Cannot assign to a batch belonging to an inactive sport',
      400,
      'VALIDATION_ERROR'
    )
  }

  if (!batch.isActive) {
    throw new AppError(
      'This batch is not currently accepting students',
      400,
      'VALIDATION_ERROR'
    )
  }

  if (batch.currentCount >= batch.maxCapacity) {
    throw Errors.BATCH_FULL()
  }

  const existingActive = await prisma.studentBatch.findFirst({
    where:  { studentId, batchId, isActive: true },
    select: { id: true },
  })

  if (existingActive) {
    throw new AppError(
      'Student is already assigned to this batch',
      409,
      'ALREADY_EXISTS'
    )
  }

  await prisma.$transaction(async (tx) => {
    const existingInactive = await tx.studentBatch.findUnique({
      where:  { studentId_batchId: { studentId, batchId } },
      select: { id: true },
    })

    if (existingInactive) {
      await tx.studentBatch.update({
        where: { id: existingInactive.id },
        data: {
          isActive:           true,
          joinedAt:           new Date(),
          leftAt:             null,
          deactivationReason: null,
          deactivatedAt:      null,
          deactivatedBy:      null,
        },
      })
    } else {
      await tx.studentBatch.create({
        data: { studentId, batchId },
      })
    }

    await tx.batch.update({
      where: { id: batchId },
      data:  { currentCount: { increment: 1 } },
    })
  })

  await safeLog('STUDENT_BATCH_ASSIGNED', { studentId, batchId }, adminUserId)

  return { studentId, batchId }
}

// ── deactivateStudentSportService ─────────────────────────────────────────────
// Ends a student's assignment to ONE specific sport/batch. Historical
// payments, receipts, and performance remain untouched. Student stays
// active for any other sports and continues to be able to log in.

export async function deactivateStudentSportService(
  studentId: number,
  batchId: number,
  input: DeactivateSportInput,
  adminUserId: number
): Promise<{ studentId: number; batchId: number }> {

  const studentBatch = await prisma.studentBatch.findFirst({
    where:  { studentId, batchId, isActive: true },
    select: { id: true },
  })

  if (!studentBatch) {
    throw new AppError(
      'Student does not have an active assignment to this batch',
      404,
      'NOT_FOUND'
    )
  }

  await prisma.$transaction(async (tx) => {
    await tx.studentBatch.update({
      where: { id: studentBatch.id },
      data: {
        isActive:           false,
        leftAt:             new Date(),
        deactivationReason: input.reason?.trim() || null,
        deactivatedAt:      new Date(),
        deactivatedBy:      adminUserId,
      },
    })

    await tx.batch.update({
      where: { id: batchId },
      data:  { currentCount: { decrement: 1 } },
    })
  })

  await safeLog('STUDENT_SPORT_DEACTIVATED', {
    studentId,
    batchId,
    reason: input.reason,
  }, adminUserId)

  return { studentId, batchId }
}

// ── safeLog ───────────────────────────────────────────────────────────────────
// Logging failures must never break any student management operation.

async function safeLog(
  action: string,
  details?: Record<string, unknown>,
  userId?: number
): Promise<void> {
  try {
    await logger.admin(action, details, userId)
  } catch {
    // Intentionally swallowed.
  }
}