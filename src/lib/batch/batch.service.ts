// src/lib/batch/batch.service.ts
// Batch management business logic — called by route handlers only.
// No HTTP concerns (no NextRequest / NextResponse).
// Uses AppError + Errors factory pattern — no BatchServiceError class.
// logger.admin() used for all batch management audit events.
// Services return raw Prisma types — route handlers handle serialization.

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { AppError, Errors } from '@/lib/errors'
import type {
  ListBatchesInput,
  CreateBatchInput,
  UpdateBatchInput,
  BatchStatusInput,
} from '@/lib/validators/batch'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface BatchSummary {
  id:           number
  name:         string
  schedule:     string
  maxCapacity:  number
  currentCount: number
  monthlyFee:   Prisma.Decimal
  isActive:     boolean
  createdAt:    Date
  sport: {
    id:       number
    name:     string
    isActive: boolean
  }
  coach: {
    id:       number
    fullName: string
  }
}

export interface BatchDetail {
  id:           number
  name:         string
  schedule:     string
  maxCapacity:  number
  currentCount: number
  monthlyFee:   Prisma.Decimal
  isActive:     boolean
  createdAt:    Date
  updatedAt:    Date
  sport: {
    id:       number
    name:     string
    isActive: boolean
  }
  coach: {
    id:       number
    fullName: string
    phone:    string
  }
  enrolledStudents: {
    id:          number
    fullName:    string
    phone:       string
    joiningDate: Date
    user: {
      username: string
      status:   string
    }
  }[]
}

export interface ListBatchesResult {
  batches: BatchSummary[]
  pagination: {
    page:       number
    limit:      number
    total:      number
    totalPages: number
  }
}

export interface CreateBatchResult {
  id:   number
  name: string
}

// ── listBatchesService ────────────────────────────────────────────────────────
// Phase 8.1 bugfix: sport.isActive was missing from this select — every
// consumer of this endpoint (AssignBatchAction, TransferBatchAction, any
// other cascading Sport→Batch dropdown built on useBatchOptions) filters
// on batch.sport.isActive, but that field was silently undefined at
// runtime, so every batch failed eligibility regardless of its actual
// state. getBatchService/updateBatchService already selected this field
// correctly — only this list endpoint had drifted.

export async function listBatchesService(
  input: ListBatchesInput
): Promise<ListBatchesResult> {

  const { page, limit, isActive, sportId, search } = input
  const skip = (page - 1) * limit

  const where: Prisma.BatchWhereInput = {}

  if (isActive !== undefined) {
    where.isActive = isActive
  }

  if (sportId !== undefined) {
    where.sportId = sportId
  }

  if (search) {
    where.name = { contains: search, mode: 'insensitive' }
  }

  const [batches, total] = await prisma.$transaction([
    prisma.batch.findMany({
      where,
      select: {
        id:           true,
        name:         true,
        schedule:     true,
        maxCapacity:  true,
        currentCount: true,
        monthlyFee:   true,
        isActive:     true,
        createdAt:    true,
        sport: {
          select: {
            id:       true,
            name:     true,
            isActive: true,
          },
        },
        coach: {
          select: {
            id:       true,
            fullName: true,
          },
        },
      },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    prisma.batch.count({ where }),
  ])

  return {
    batches,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// ── getBatchService ───────────────────────────────────────────────────────────
// Returns full batch detail including currently enrolled students.
// Enrolled students = StudentBatch.isActive = true.

export async function getBatchService(
  batchId: number
): Promise<BatchDetail> {

  const batch = await prisma.batch.findUnique({
    where:  { id: batchId },
    select: {
      id:           true,
      name:         true,
      schedule:     true,
      maxCapacity:  true,
      currentCount: true,
      monthlyFee:   true,
      isActive:     true,
      createdAt:    true,
      updatedAt:    true,
      sport: {
        select: {
          id:       true,
          name:     true,
          isActive: true,
        },
      },
      coach: {
        select: {
          id:       true,
          fullName: true,
          phone:    true,
        },
      },
      studentBatches: {
        where:  { isActive: true },
        select: {
          student: {
            select: {
              id:          true,
              fullName:    true,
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
        },
        orderBy: { student: { fullName: 'asc' } },
      },
    },
  })

  if (!batch) {
    throw Errors.NOT_FOUND('Batch')
  }

  return {
    id:           batch.id,
    name:         batch.name,
    schedule:     batch.schedule,
    maxCapacity:  batch.maxCapacity,
    currentCount: batch.currentCount,
    monthlyFee:   batch.monthlyFee,
    isActive:     batch.isActive,
    createdAt:    batch.createdAt,
    updatedAt:    batch.updatedAt,
    sport:        batch.sport,
    coach:        batch.coach,
    enrolledStudents: batch.studentBatches.map((sb) => sb.student),
  }
}

// ── createBatchService ────────────────────────────────────────────────────────
// Validates sport is active, coach exists, then creates batch.
// currentCount starts at Prisma default(0) — never set here.

export async function createBatchService(
  input: CreateBatchInput,
  adminUserId: number
): Promise<CreateBatchResult> {

  // 1. Validate sport exists and is active
  const sport = await prisma.sport.findUnique({
    where:  { id: input.sportId },
    select: { id: true, isActive: true },
  })

  if (!sport) {
    throw Errors.NOT_FOUND('Sport')
  }

  if (!sport.isActive) {
    throw new AppError(
      'Cannot create a batch for an inactive sport',
      400,
      'VALIDATION_ERROR'
    )
  }

  // 2. Validate coach exists
  const coach = await prisma.coach.findUnique({
    where:  { id: input.coachId },
    select: { id: true },
  })

  if (!coach) {
    throw Errors.NOT_FOUND('Coach')
  }

  // 3. Create batch
  const batch = await prisma.batch.create({
    data: {
      name:        input.name.trim(),
      sportId:     input.sportId,
      coachId:     input.coachId,
      schedule:    input.schedule.trim(),
      maxCapacity: input.maxCapacity,
      monthlyFee:  new Prisma.Decimal(input.monthlyFee),
    },
    select: {
      id:   true,
      name: true,
    },
  })

  await safeLog('BATCH_CREATED', {
    batchId:  batch.id,
    name:     batch.name,
    sportId:  input.sportId,
    coachId:  input.coachId,
  }, adminUserId)

  return batch
}

// ── updateBatchService ────────────────────────────────────────────────────────
// Updatable: name, coachId, schedule, maxCapacity, monthlyFee
// Locked:    sportId, currentCount, isActive, createdAt
// maxCapacity cannot be reduced below currentCount.

export async function updateBatchService(
  batchId:     number,
  input:       UpdateBatchInput,
  adminUserId: number
): Promise<BatchDetail> {

  // 1. Confirm batch exists and read currentCount
  const existing = await prisma.batch.findUnique({
    where:  { id: batchId },
    select: { id: true, currentCount: true },
  })

  if (!existing) {
    throw Errors.NOT_FOUND('Batch')
  }

  // 2. Validate maxCapacity >= currentCount
  if (
    input.maxCapacity !== undefined &&
    input.maxCapacity < existing.currentCount
  ) {
    throw new AppError(
      `Max capacity cannot be less than the current enrolment (${existing.currentCount})`,
      400,
      'VALIDATION_ERROR'
    )
  }

  // 3. Validate new coach exists if coachId is being updated
  if (input.coachId !== undefined) {
    const coach = await prisma.coach.findUnique({
      where:  { id: input.coachId },
      select: { id: true },
    })

    if (!coach) {
      throw Errors.NOT_FOUND('Coach')
    }
  }

  // 4. Apply update
  const updated = await prisma.batch.update({
    where: { id: batchId },
    data: {
      ...(input.name        !== undefined && { name:        input.name.trim() }),
      ...(input.coachId     !== undefined && { coachId:     input.coachId }),
      ...(input.schedule    !== undefined && { schedule:    input.schedule.trim() }),
      ...(input.maxCapacity !== undefined && { maxCapacity: input.maxCapacity }),
      ...(input.monthlyFee  !== undefined && { monthlyFee:  new Prisma.Decimal(input.monthlyFee) }),
    },
    select: {
      id:           true,
      name:         true,
      schedule:     true,
      maxCapacity:  true,
      currentCount: true,
      monthlyFee:   true,
      isActive:     true,
      createdAt:    true,
      updatedAt:    true,
      sport: {
        select: {
          id:       true,
          name:     true,
          isActive: true,
        },
      },
      coach: {
        select: {
          id:       true,
          fullName: true,
          phone:    true,
        },
      },
      studentBatches: {
        where:  { isActive: true },
        select: {
          student: {
            select: {
              id:          true,
              fullName:    true,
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
        },
        orderBy: { student: { fullName: 'asc' } },
      },
    },
  })

  await safeLog('BATCH_UPDATED', {
    batchId,
    updatedFields: Object.keys(input),
  }, adminUserId)

  return {
    id:           updated.id,
    name:         updated.name,
    schedule:     updated.schedule,
    maxCapacity:  updated.maxCapacity,
    currentCount: updated.currentCount,
    monthlyFee:   updated.monthlyFee,
    isActive:     updated.isActive,
    createdAt:    updated.createdAt,
    updatedAt:    updated.updatedAt,
    sport:        updated.sport,
    coach:        updated.coach,
    enrolledStudents: updated.studentBatches.map((sb) => sb.student),
  }
}

// ── updateBatchStatusService ──────────────────────────────────────────────────
// Flips Batch.isActive only.
// No cascade to StudentBatch, currentCount, or RegistrationRequests.
// Existing students remain linked per FINAL_REQUIREMENTS.

export async function updateBatchStatusService(
  batchId:     number,
  input:       BatchStatusInput,
  adminUserId: number
): Promise<{ batchId: number; isActive: boolean }> {

  const batch = await prisma.batch.findUnique({
    where:  { id: batchId },
    select: { id: true, isActive: true },
  })

  if (!batch) {
    throw Errors.NOT_FOUND('Batch')
  }

  if (batch.isActive === input.isActive) {
    const state = input.isActive ? 'active' : 'inactive'
    throw new AppError(
      `Batch is already ${state}`,
      409,
      'ALREADY_EXISTS'
    )
  }

  await prisma.batch.update({
    where: { id: batchId },
    data:  { isActive: input.isActive },
  })

  const action = input.isActive ? 'BATCH_ACTIVATED' : 'BATCH_DEACTIVATED'

  await safeLog(action, { batchId, isActive: input.isActive }, adminUserId)

  return { batchId, isActive: input.isActive }
}

// ── safeLog ───────────────────────────────────────────────────────────────────
// Logging failures must never break any batch management operation.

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