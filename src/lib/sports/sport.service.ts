// src/lib/sports/sport.service.ts
// Sport management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no SportServiceError class.
// logger.admin() used for all sport management audit events.
// Services return raw Prisma types — route handlers handle serialization.

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { AppError, Errors } from '@/lib/errors'
import type {
  ListSportsInput,
  CreateSportInput,
  UpdateSportInput,
  SportStatusInput,
} from '@/lib/validators/sport'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SportSummary {
  id: number
  name: string
  description: string | null
  isActive: boolean
  createdAt: Date
  batchCount: number
}

export interface ListSportsResult {
  sports: SportSummary[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateSportResult {
  id: number
  name: string
}

export interface UpdateSportResult {
  id: number
  name: string
  description: string | null
  isActive: boolean
  updatedAt: Date
}

// ── listSportsService ──────────────────────────────────────────────────────────
// Returns paginated list of sports with optional filters (isActive, search).
// Includes batchCount via Prisma _count relation.
// Ordered by name ascending.

export async function listSportsService(
  input: ListSportsInput
): Promise<ListSportsResult> {
  const { page = 1, limit = 20, isActive, search } = input

  const skip = (page - 1) * limit

  // Build where clause for optional filters
  const where: Prisma.SportWhereInput = {}

  if (isActive !== undefined) {
    where.isActive = isActive
  }

  if (search) {
    where.name = { contains: search, mode: 'insensitive' }
  }

  // Execute in transaction: findMany + count for consistency
  const [sports, total] = await prisma.$transaction([
    prisma.sport.findMany({
      where,
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { batches: true },
        },
      },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    prisma.sport.count({ where }),
  ])

  return {
    sports: sports.map((sport: typeof sports[number]) => ({
      id: sport.id,
      name: sport.name,
      description: sport.description,
      isActive: sport.isActive,
      createdAt: sport.createdAt,
      batchCount: sport._count.batches,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── createSportService ────────────────────────────────────────────────────────
// Validates sport name is unique (case-insensitive), then creates sport.
// isActive defaults to true via Prisma schema — never accepted as input.

export async function createSportService(
  input: CreateSportInput,
  adminUserId: number
): Promise<CreateSportResult> {
  // 1. Validate name is not already taken (case-insensitive)
  const existing = await prisma.sport.findFirst({
    where: {
      name: {
        equals: input.name.trim(),
        mode: 'insensitive',
      },
    },
    select: { id: true },
  })

  if (existing) {
    throw Errors.ALREADY_EXISTS('Sport name')
  }

  // 2. Create sport
  const sport = await prisma.sport.create({
    data: {
      name: input.name.trim(),
      description: input.description ? input.description.trim() : null,
    },
    select: {
      id: true,
      name: true,
    },
  })

  // 3. Log the creation
  await safeLog('SPORT_CREATED', {
    sportId: sport.id,
    name: sport.name,
  }, adminUserId)

  return sport
}

// ── updateSportService ────────────────────────────────────────────────────────
// Updates sport fields (name, description).
// isActive is never updatable — managed exclusively by the status route.
// Validates new name is not taken by another sport (case-insensitive).

export async function updateSportService(
  sportId: number,
  input: UpdateSportInput,
  adminUserId: number
): Promise<UpdateSportResult> {
  // 1. Confirm sport exists
  const existing = await prisma.sport.findUnique({
    where: { id: sportId },
    select: { id: true },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Sport')
  }

  // 2. Validate new name is not taken by another sport (if name is being updated)
  if (input.name !== undefined) {
    const nameExists = await prisma.sport.findFirst({
      where: {
        AND: [
          {
            name: {
              equals: input.name.trim(),
              mode: 'insensitive',
            },
          },
          {
            id: { not: sportId }, // Exclude current sport
          },
        ],
      },
      select: { id: true },
    })

    if (nameExists) {
      throw Errors.ALREADY_EXISTS('Sport name')
    }
  }

  // 3. Apply update
  const updated = await prisma.sport.update({
    where: { id: sportId },
    data: {
      ...(input.name !== undefined && { name: input.name.trim() }),
      ...(input.description !== undefined && {
        description: input.description ? input.description.trim() : null,
      }),
    },
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
      updatedAt: true,
    },
  })

  // 4. Log the update
  await safeLog('SPORT_UPDATED', {
    sportId,
    updatedFields: Object.keys(input),
  }, adminUserId)

  return updated
}

// ── updateSportStatusService ───────────────────────────────────────────────────
// Flips Sport.isActive only.
// No cascade to Batch or RegistrationRequest — existing batches remain linked.
// Prevents toggling to a state the sport is already in (idempotency check).

export async function updateSportStatusService(
  sportId: number,
  input: SportStatusInput,
  adminUserId: number
): Promise<{ sportId: number; isActive: boolean }> {
  // 1. Confirm sport exists and read current state
  const sport = await prisma.sport.findUnique({
    where: { id: sportId },
    select: { id: true, isActive: true },
  })

  if (!sport) {
    throw Errors.NOT_FOUND('Sport')
  }

  // 2. Check if already in requested state
  if (sport.isActive === input.isActive) {
    const state = input.isActive ? 'active' : 'inactive'
    throw new AppError(
      `Sport is already ${state}`,
      409,
      'ALREADY_EXISTS'
    )
  }

  // 3. Update isActive
  await prisma.sport.update({
    where: { id: sportId },
    data: { isActive: input.isActive },
  })

  // 4. Log the status change
  const action = input.isActive ? 'SPORT_ACTIVATED' : 'SPORT_DEACTIVATED'

  await safeLog(action, {
    sportId,
    isActive: input.isActive,
  }, adminUserId)

  return { sportId, isActive: input.isActive }
}

// ── safeLog ───────────────────────────────────────────────────────────────────
// Logging failures must never break any sport management operation.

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