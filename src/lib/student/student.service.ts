// src/lib/student/student.service.ts
// Student management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern (not a custom service error class).
// logger.admin() used for all student management audit events.

import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { AppError, Errors } from '@/lib/errors'
import { hashPassword } from '@/lib/auth/password'
import type {
  ListStudentsInput,
  UpdateStudentInput,
  StudentStatusInput,
  BatchTransferInput,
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
    id:       number
    isActive: boolean
    joinedAt: Date
    leftAt:   Date | null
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

  const { page, limit, status, search } = input
  const skip = (page - 1) * limit

  // Build where clause
  const where: Record<string, unknown> = {}

  if (status) {
    where.user = { status }
  }

  if (search) {
    const searchFilter = {
      OR: [
        { fullName: { contains: search, mode: 'insensitive' } },
        { user:     { username: { contains: search, mode: 'insensitive' } } },
        { phone:    { contains: search } },
      ],
    }
    // Merge search with existing user filter if present
    if (status) {
      where.AND = [
        { user: { status } },
        searchFilter,
      ]
      delete where.user
    } else {
      Object.assign(where, searchFilter)
    }
  }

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
// Route handler derives currentBatch and batchHistory from the array.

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
          id:       true,
          isActive: true,
          joinedAt: true,
          leftAt:   true,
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
          id:       true,
          isActive: true,
          joinedAt: true,
          leftAt:   true,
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
// Transfers a student from their current active batch to a new batch.
// All writes in a single transaction:
//   1. Close current StudentBatch (isActive=false, leftAt=now)
//   2. Create new StudentBatch
//   3. Decrement old Batch.currentCount
//   4. Increment new Batch.currentCount

export async function transferStudentBatchService(
  studentId: number,
  input: BatchTransferInput,
  adminUserId: number
): Promise<{ studentId: number; newBatchId: number }> {

  const newBatchId = input.batchId

  // 1. Confirm student exists
  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: {
      id: true,
      studentBatches: {
        where:  { isActive: true },
        select: { id: true, batchId: true },
      },
    },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  // 2. Confirm student has an active batch assignment
  const currentBatchAssignment = student.studentBatches[0]
  if (!currentBatchAssignment) {
    throw new AppError(
      'Student does not have an active batch assignment',
      400,
      'VALIDATION_ERROR'
    )
  }

  const oldBatchId = currentBatchAssignment.batchId

  // 3. Prevent transfer to the same batch
  if (oldBatchId === newBatchId) {
    throw new AppError(
      'Student is already assigned to this batch',
      409,
      'ALREADY_EXISTS'
    )
  }

// 4. Confirm new batch exists, belongs to active sport, is active, and has capacity
  const newBatch = await prisma.batch.findUnique({
    where:  { id: newBatchId },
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
    throw new AppError('Target batch is Full', 400, 'BATCH_FULL')
  }

  // 5. Execute transfer in single transaction
  await prisma.$transaction(async (tx) => {

    // Close current batch assignment
    await tx.studentBatch.update({
      where: { id: currentBatchAssignment.id },
      data: {
        isActive: false,
        leftAt:   new Date(),
      },
    })

    // Create new batch assignment
    await tx.studentBatch.create({
      data: {
        studentId,
        batchId: newBatchId,
      },
    })

    // Decrement old batch count
    await tx.batch.update({
      where: { id: oldBatchId },
      data:  { currentCount: { decrement: 1 } },
    })

    // Increment new batch count
    await tx.batch.update({
      where: { id: newBatchId },
      data:  { currentCount: { increment: 1 } },
    })
  })

  await safeLog('STUDENT_BATCH_TRANSFERRED', {
    studentId,
    oldBatchId,
    newBatchId,
  }, adminUserId)

  return { studentId, newBatchId }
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