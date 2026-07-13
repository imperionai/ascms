// src/lib/coach/coach.service.ts
// Coach management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no CoachServiceError class.
// logger.admin() used for all coach management audit events.
// Services return raw Prisma types — route handlers handle serialization.


import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { AppError, Errors }  from '@/lib/errors'
import { Prisma }             from '@prisma/client'
import { buildCoachSearchFilter } from '@/lib/search'
import { hashPassword } from '@/lib/auth/password'
import type {
  ListCoachesInput,
  CreateCoachInput,
  UpdateCoachInput,
  CoachStatusInput,
} from '@/lib/validators/coach'
import type { ResetPasswordInput } from '@/lib/validators/password'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CoachSummary {
  id:               number
  fullName:         string
  phone:            string
  specialization:   string | null
  joiningDate:      Date
  user: {
    id:       number
    username: string
    status:   string
  }
  activeBatchCount: number
}

export interface CoachDetail {
  id:             number
  fullName:       string
  phone:          string
  specialization: string | null
  joiningDate:    Date
  createdAt:      Date
  updatedAt:      Date
  user: {
    id:       number
    username: string
    status:   string
  }
  batches: {
    id:         number
    name:       string
    schedule:   string
    monthlyFee: Prisma.Decimal
    isActive:   boolean
    createdAt:  Date
    sport: {
      id:   number
      name: string
    }
  }[]
}

export interface ListCoachesResult {
  coaches:    CoachSummary[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

export interface CreateCoachResult {
  id:       number
  userId:   number
  username: string
}

export interface ResetCoachPasswordResult {
  coachId: number
}

export interface CoachStudentsResult {
  students: {
    id:          number
    fullName:    string
    gender:      string
    phone:       string
    joiningDate: Date
    user: {
      username: string
      status:   string
    }
    batch: {
      id:   number
      name: string
    }
    sport: {
      id:   number
      name: string
    }
  }[]
}

// ── listCoachesService ────────────────────────────────────────────────────────

export async function listCoachesService(
  input: ListCoachesInput
): Promise<ListCoachesResult> {

  const { page, limit, status, search, sportId, batchId } = input
  const skip = (page - 1) * limit

  // Build where clause. Phase 8.1 Batch 8c: sportId/batchId join through
  // Coach's DIRECT batches relation (a Coach owns Batches, unlike
  // Students/Fees/Payments/Receipts which reach batches via StudentBatch)
  // -- restricted to isActive: true, so the filter reflects a coach's
  // CURRENT assignments, not historical ones. Uses the shared
  // buildCoachSearchFilter (src/lib/search.ts) instead of a hand-rolled
  // OR clause.
  const conditions: Prisma.CoachWhereInput[] = []

  if (status) {
    conditions.push({ user: { status } })
  }

  if (search) {
    conditions.push(buildCoachSearchFilter(search))
  }

  if (sportId !== undefined || batchId !== undefined) {
    const batchWhere: Prisma.BatchWhereInput = { isActive: true }
    if (batchId !== undefined) batchWhere.id = batchId
    if (sportId !== undefined) batchWhere.sportId = sportId
    conditions.push({ batches: { some: batchWhere } })
  }

  const where: Prisma.CoachWhereInput = conditions.length > 0 ? { AND: conditions } : {}

  const [coaches, total] = await prisma.$transaction([
    prisma.coach.findMany({
      where,
      select: {
        id:             true,
        fullName:       true,
        phone:          true,
        specialization: true,
        joiningDate:    true,
        user: {
          select: {
            id:       true,
            username: true,
            status:   true,
          },
        },
        batches: {
          where:  { isActive: true },
          select: { id: true },
        },
      },
      orderBy: { fullName: 'asc' },
      skip,
      take: limit,
    }),
    prisma.coach.count({ where }),
  ])

  return {
    coaches: coaches.map((coach) => ({
      id:               coach.id,
      fullName:         coach.fullName,
      phone:            coach.phone,
      specialization:   coach.specialization,
      joiningDate:      coach.joiningDate,
      user:             coach.user,
      activeBatchCount: coach.batches.length,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getCoachService ───────────────────────────────────────────────────────────

export async function getCoachService(
  coachId: number
): Promise<CoachDetail> {

  const coach = await prisma.coach.findUnique({
    where:  { id: coachId },
    select: {
      id:             true,
      fullName:       true,
      phone:          true,
      specialization: true,
      joiningDate:    true,
      createdAt:      true,
      updatedAt:      true,
      user: {
        select: {
          id:       true,
          username: true,
          status:   true,
        },
      },
      batches: {
        select: {
          id:         true,
          name:       true,
          schedule:   true,
          monthlyFee: true,
          isActive:   true,
          createdAt:  true,
          sport: {
            select: {
              id:   true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  return coach
}

// ── createCoachService ────────────────────────────────────────────────────────
// Creates User (role=COACH, status=ACTIVE) and Coach in one transaction.
// Initial password = admin-supplied password (createCoachSchema.password),
// hashed immediately with hashPassword(). Never derived from phone.
// Username checked against users table only — no registration requests check.

export async function createCoachService(
  input: CreateCoachInput,
  adminUserId: number
): Promise<CreateCoachResult> {

  const username = input.username

  // 1. Check username availability
  const existingUser = await prisma.user.findUnique({
    where:  { username },
    select: { id: true },
  })

  if (existingUser) {
    throw new AppError(
      'This username is already taken',
      409,
      'ALREADY_EXISTS'
    )
  }

  // 2. Hash the admin-supplied initial password
  const passwordHash = await hashPassword(input.password)

  // 3. Create User + Coach in single interactive transaction
  const result = await prisma.$transaction(async (tx) => {

    const newUser = await tx.user.create({
      data: {
        username,
        passwordHash,
        role:   'COACH',
        status: 'ACTIVE',
        email:  null,
      },
      select: { id: true, username: true },
    })

    const newCoach = await tx.coach.create({
      data: {
        userId:         newUser.id,
        fullName:       input.fullName.trim(),
        phone:          input.phone,
        specialization: input.specialization?.trim() ?? null,
      },
      select: { id: true },
    })

    return { newUser, newCoach }
  })

  await safeLog('COACH_CREATED', {
    coachId:  result.newCoach.id,
    userId:   result.newUser.id,
    username,
  }, adminUserId)

  return {
    id:       result.newCoach.id,
    userId:   result.newUser.id,
    username: result.newUser.username,
  }
}

// ── updateCoachService ────────────────────────────────────────────────────────
// Updatable: fullName, phone, specialization
// Locked:    username, userId, joiningDate

export async function updateCoachService(
  coachId: number,
  input: UpdateCoachInput,
  adminUserId: number
): Promise<CoachDetail> {

  const existing = await prisma.coach.findUnique({
    where:  { id: coachId },
    select: { id: true },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Coach')
  }

  const updated = await prisma.coach.update({
    where: { id: coachId },
    data: {
      ...(input.fullName       !== undefined && { fullName:       input.fullName.trim() }),
      ...(input.phone          !== undefined && { phone:          input.phone }),
      ...(input.specialization !== undefined && { specialization: input.specialization?.trim() ?? null }),
    },
    select: {
      id:             true,
      fullName:       true,
      phone:          true,
      specialization: true,
      joiningDate:    true,
      createdAt:      true,
      updatedAt:      true,
      user: {
        select: {
          id:       true,
          username: true,
          status:   true,
        },
      },
      batches: {
        select: {
          id:         true,
          name:       true,
          schedule:   true,
          monthlyFee: true,
          isActive:   true,
          createdAt:  true,
          sport: {
            select: {
              id:   true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  await safeLog('COACH_UPDATED', {
    coachId,
    updatedFields: Object.keys(input),
  }, adminUserId)

  return updated
}

// ── updateCoachStatusService ──────────────────────────────────────────────────
// Updates User.status only — does NOT unassign batches.

export async function updateCoachStatusService(
  coachId: number,
  input: CoachStatusInput,
  adminUserId: number
): Promise<{ coachId: number; status: string }> {

  const coach = await prisma.coach.findUnique({
    where:  { id: coachId },
    select: {
      id:     true,
      userId: true,
      user:   { select: { status: true } },
    },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  if (coach.user.status === input.status) {
    throw new AppError(
      `Coach is already ${input.status.toLowerCase()}`,
      409,
      'ALREADY_EXISTS'
    )
  }

  await prisma.user.update({
    where: { id: coach.userId },
    data:  { status: input.status },
  })

  const action = input.status === 'ACTIVE'
    ? 'COACH_REACTIVATED'
    : 'COACH_DEACTIVATED'

  await safeLog(action, { coachId, status: input.status }, adminUserId)

  return { coachId, status: input.status }
}


// ── resetCoachPasswordService ─────────────────────────────────────────────────
// Admin-only. Sets a new password for an existing coach.
// The old password is never read, returned, or logged — only the new hash
// is ever persisted.
//
// Session note: this architecture is JWT-only (no session table — see
// auth.service.ts). Resetting the password hash here affects future logins
// only. It does NOT invalidate any already-issued access token (valid until
// its 15-minute expiry) or refresh token (valid until its 7-day expiry),
// since refreshService only re-checks User.status, not passwordHash. If
// immediate session invalidation on password reset is required later, it
// would need either a session/token-denylist table or a passwordChangedAt
// timestamp checked during refresh — out of scope for this batch.

export async function resetCoachPasswordService(
  coachId: number,
  input: ResetPasswordInput,
  adminUserId: number
): Promise<ResetCoachPasswordResult> {

  const coach = await prisma.coach.findUnique({
    where:  { id: coachId },
    select: { id: true, userId: true },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  const passwordHash = await hashPassword(input.password)

  await prisma.user.update({
    where: { id: coach.userId },
    data:  { passwordHash },
  })

  await safeLog('COACH_PASSWORD_RESET', { coachId }, adminUserId)

  return { coachId }
}


// ── getCoachStudentsService ───────────────────────────────────────────────────
// Coach-facing — resolves coach from User.id (x-user-id set by middleware).
// Returns active students across all of the coach's active batches.

export async function getCoachStudentsService(
  userId: number
): Promise<CoachStudentsResult> {

  // 1. Resolve coach from userId
  const coach = await prisma.coach.findUnique({
    where:  { userId },
    select: { id: true },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  // 2. Fetch active StudentBatches across coach's active batches, for
  //    students who are also globally ACTIVE. Phase 8.1: whole-student
  //    deactivation deliberately does NOT touch StudentBatch (see
  //    updateStudentStatusService's own comment) — so without this
  //    student.user.status check, a globally-deactivated student would
  //    still appear in their coach's roster since their StudentBatch rows
  //    remain isActive: true. This is the minimal read-side fix; no write
  //    path changes, no StudentBatch/currentCount behavior affected.
  const studentBatches = await prisma.studentBatch.findMany({
    where: {
      isActive: true,
      student: {
        user: { status: 'ACTIVE' },
      },
      batch: {
        coachId:  coach.id,
        isActive: true,
      },
    },
    select: {
      student: {
        select: {
          id:          true,
          fullName:    true,
          gender:      true,
          phone:       true,
          joiningDate: true,
          user: {
            select: {
              username: true,
              status:   true,
            },
          },
        },
      },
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
    orderBy: { student: { fullName: 'asc' } },
  })

  return {
    students: studentBatches.map((sb) => ({
      id:          sb.student.id,
      fullName:    sb.student.fullName,
      gender:      sb.student.gender,
      phone:       sb.student.phone,
      joiningDate: sb.student.joiningDate,
      user:        sb.student.user,
      batch: {
        id:   sb.batch.id,
        name: sb.batch.name,
      },
      sport: {
        id:   sb.batch.sport.id,
        name: sb.batch.sport.name,
      },
    })),
  }
}

// ── safeLog ───────────────────────────────────────────────────────────────────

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