// src/lib/performance/performance.service.ts
// Performance management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no PerformanceServiceError class.
// logger.system() used for performance record events via safeLog() — there is
// no dedicated COACH log category (only AUTH, PAYMENT, REGISTRATION, ADMIN,
// SYSTEM, ERROR exist), so coach-initiated writes are logged under SYSTEM.
// Services return raw Prisma types — route handlers handle serialization.
// Attendance is intentionally out of scope — deferred to a future standalone
// Attendance module.

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { Errors } from '@/lib/errors'
import { buildStudentSearchFilter } from '@/lib/search'
import type {
  CreatePerformanceInput,
  ListPerformanceInput,
} from '@/lib/validators/performance'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface PerformanceRecord {
  id:             number
  evaluationDate: Date
  punctuality:    number
  technique:      number
  fitness:        number
  discipline:     number
  remarks:        string | null
  createdAt:      Date
  updatedAt:      Date
  student: {
    id:       number
    fullName: string
  }
  coach: {
    id:       number
    fullName: string
  }
}

export interface ListPerformanceResult {
  performances: PerformanceRecord[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

// ── Shared select shape ─────────────────────────────────────────────────────────
// Used by create/list so the returned shape is identical everywhere.

const performanceSelect = {
  id:             true,
  evaluationDate: true,
  punctuality:    true,
  technique:      true,
  fitness:        true,
  discipline:     true,
  remarks:        true,
  createdAt:      true,
  updatedAt:      true,
  student: {
    select: {
      id:       true,
      fullName: true,
    },
  },
  coach: {
    select: {
      id:       true,
      fullName: true,
    },
  },
} satisfies Prisma.PerformanceSelect

// ── assertStudentExists ──────────────────────────────────────────────────────────
// Confirms the studentId actually refers to a real Student before any
// ownership check runs, so a nonexistent studentId returns NOT_FOUND rather
// than the misleading FORBIDDEN a missing StudentBatch join would otherwise produce.

async function assertStudentExists(studentId: number): Promise<void> {
  const student = await prisma.student.findUnique({
    where:  { id: studentId },
    select: { id: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }
}

// ── assertStudentAssignedToCoach ─────────────────────────────────────────────────
// Ownership check: a coach may only record performance for students currently
// in one of the coach's own active batches. Mirrors the join used by
// getCoachStudentsService in coach.service.ts (StudentBatch.isActive +
// Batch.isActive + Batch.coachId), scoped down to a single studentId.

async function assertStudentAssignedToCoach(
  studentId: number,
  coachId:   number
): Promise<void> {

  const assignment = await prisma.studentBatch.findFirst({
    where: {
      studentId,
      isActive: true,
      batch: {
        coachId:  coachId,
        isActive: true,
      },
    },
    select: { id: true },
  })

  if (!assignment) {
    throw Errors.FORBIDDEN()
  }
}

// ── createPerformanceService ─────────────────────────────────────────────────────
// Coach records one evaluation for a student on a given date.
// coachUserId is the authenticated coach's User.id (from JWT x-user-id header) —
// resolved to Coach.id internally, matching the coach module's identity pattern.
// Ownership is verified before the write. The (studentId, coachId, evaluationDate)
// unique constraint is the final safety net against race conditions / duplicate
// submissions — caught here as P2002 and translated to a domain error.

export async function createPerformanceService(
  coachUserId: number,
  input:       CreatePerformanceInput
): Promise<PerformanceRecord> {

  const coach = await prisma.coach.findUnique({
    where:  { userId: coachUserId },
    select: { id: true },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  await assertStudentExists(input.studentId)
  await assertStudentAssignedToCoach(input.studentId, coach.id)

  try {
    const created = await prisma.performance.create({
      data: {
        studentId:      input.studentId,
        coachId:        coach.id,
        evaluationDate: input.evaluationDate,
        punctuality:    input.punctuality,
        technique:      input.technique,
        fitness:        input.fitness,
        discipline:     input.discipline,
        remarks:        input.remarks ?? null,
      },
      select: performanceSelect,
    })

    await safeLog('PERFORMANCE_RECORDED', {
      performanceId:  created.id,
      studentId:      input.studentId,
      coachId:        coach.id,
      coachUserId,
      evaluationDate: input.evaluationDate,
    })

    return created

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw Errors.ALREADY_EXISTS(
        'An evaluation for this student on this date'
      )
    }
    throw error
  }
}

// ── getCoachPerformanceService ───────────────────────────────────────────────────
// Coach-facing list — returns evaluations recorded by this coach only.
// Optional studentId filter narrows to a single student; no cross-coach data
// is ever returned regardless of the filter supplied.

export async function getCoachPerformanceService(
  coachUserId: number,
  input:       ListPerformanceInput
): Promise<ListPerformanceResult> {

  const coach = await prisma.coach.findUnique({
    where:  { userId: coachUserId },
    select: { id: true },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  const { page, limit, studentId, search } = input
  const skip = (page - 1) * limit

  const where: Prisma.PerformanceWhereInput = { coachId: coach.id }

  if (studentId !== undefined) {
    await assertStudentExists(studentId)
    await assertStudentAssignedToCoach(studentId, coach.id)
    where.studentId = studentId
  }

  // Phase 8.1 Batch 8c: search matches the evaluated student's name/
  // username/phone/ID — joins through Performance's direct `student`
  // relation (not studentBatch, since Performance has no batch/sport link
  // at all — the architectural gap flagged in this batch's audit). Can be
  // combined with studentId, though the UI only ever supplies one or the
  // other in practice.
  if (search) {
    where.student = buildStudentSearchFilter(search)
  }

  const [performances, total] = await prisma.$transaction([
    prisma.performance.findMany({
      where,
      select:  performanceSelect,
      orderBy: [
        { evaluationDate: 'desc' },
        { createdAt:      'desc' },
      ],
      skip,
      take: limit,
    }),
    prisma.performance.count({ where }),
  ])

  return {
    performances,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getStudentPerformanceService ─────────────────────────────────────────────────
// Student-facing list — returns the authenticated student's own evaluation
// history only. Any studentId supplied in the query is ignored; scope is
// always resolved from the JWT, matching getStudentFeesService's pattern.

export async function getStudentPerformanceService(
  studentUserId: number,
  input:         ListPerformanceInput
): Promise<ListPerformanceResult> {

  const student = await prisma.student.findUnique({
    where:  { userId: studentUserId },
    select: { id: true },
  })

  if (!student) {
    throw Errors.NOT_FOUND('Student')
  }

  const { page, limit } = input
  const skip = (page - 1) * limit

  const where: Prisma.PerformanceWhereInput = { studentId: student.id }

  const [performances, total] = await prisma.$transaction([
    prisma.performance.findMany({
      where,
      select:  performanceSelect,
      orderBy: [
        { evaluationDate: 'desc' },
        { createdAt:      'desc' },
      ],
      skip,
      take: limit,
    }),
    prisma.performance.count({ where }),
  ])

  return {
    performances,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── safeLog ───────────────────────────────────────────────────────────────────
// Logging failures must never break any performance management operation.
// logger.system() only accepts (action, details) — no userId param — so the
// acting coach's User.id is folded into details by the caller instead.

async function safeLog(
  action:   string,
  details?: Record<string, unknown>
): Promise<void> {
  try {
    await logger.system(action, details)
  } catch {
    // Intentionally swallowed.
  }
}