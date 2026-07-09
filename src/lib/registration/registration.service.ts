// src/lib/registration/registration.service.ts
// Registration business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Mirrors src/lib/auth/auth.service.ts structure exactly.

import { prisma } from '@/lib/prisma'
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
    sport: { name: string }
    batch: { name: string }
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
  meta: RegistrationRequestMeta
): Promise<SubmitRegistrationResult> {

  const username = input.username

  // 1. Validate sport
  await validateSport(input.sportId)

  // 2. Validate batch
  await validateBatch(input.batchId, input.sportId)

  // 3. Validate username
  await validateUsername(username)

  // 4. Hash the student-chosen password immediately.
  //    Only the hash is ever persisted — plaintext never touches the database
  //    or any log line.
  const passwordHash = await hashPassword(input.password)

  // 5. Create registration request
  const request = await prisma.registrationRequest.create({
    data: {
      username,
      fullName: input.fullName.trim(),
      gender: input.gender,
      phone: input.phone,
      address: input.address?.trim() ?? null,
      guardianName: input.guardianName?.trim() ?? null,
      guardianPhone: input.guardianPhone ?? null,
      sportId: input.sportId,
      batchId: input.batchId,
      passwordHash,
      status: 'PENDING',
    },
    select: {
      id: true,
      username: true,
    },
  })

  // 5. Audit log — failure must never break submission
  await safeLog('REGISTRATION_REQUEST_SUBMITTED', {
    registrationRequestId: request.id,
    username,
    sportId: input.sportId,
    batchId: input.batchId,
  })

  return {
    id: request.id,
    username: request.username,
  }
}

// ── approveRegistrationService ────────────────────────────────────────────────

export async function approveRegistrationService(
  registrationRequestId: number,
  adminUserId: number
): Promise<ApproveRegistrationResult> {

  // 1. Fetch registration request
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
      sportId: true,
      batchId: true,
      passwordHash: true,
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

  // 4. Recheck batch capacity — Stage 2 (race condition prevention)
  await validateBatch(request.batchId, request.sportId)

  // 5. Use the password hash captured at submission time.
  //    The student chose this password themselves — the admin never sees it,
  //    and it is never re-derived from phone or any other field.
  const { passwordHash } = request

  // 6. All DB writes in one interactive transaction
  const txResult = await prisma.$transaction(async (tx) => {

    // 6a. Create User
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

    // 6b. Create Student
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

    // 6c. Create StudentBatch
    await tx.studentBatch.create({
      data: {
        studentId: newStudent.id,
        batchId: request.batchId,
      },
    })

    // 6d. Increment Batch.currentCount
    await tx.batch.update({
      where: { id: request.batchId },
      data: { currentCount: { increment: 1 } },
    })

    // 6e. Mark registration request APPROVED
    await tx.registrationRequest.update({
      where: { id: registrationRequestId },
      data: {
        status: 'APPROVED',
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
      },
    })

    return { newUser, newStudent }
  })

  // 7. Audit log — failure must never break approval
  await safeLog('REGISTRATION_APPROVED', {
    registrationRequestId,
    userId: txResult.newUser.id,
    studentId: txResult.newStudent.id,
    username: request.username,
    batchId: request.batchId,
  }, adminUserId)

  return {
    registrationRequestId,
    userId: txResult.newUser.id,
    studentId: txResult.newStudent.id,
    username: request.username,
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
        sport: { select: { name: true } },
        batch: { select: { name: true } },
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