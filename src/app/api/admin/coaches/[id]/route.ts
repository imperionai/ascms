// src/app/api/admin/coaches/[id]/route.ts
// GET /api/admin/coaches/[id] — complete coach profile
// PUT /api/admin/coaches/[id] — update allowed coach fields
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in coach.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { updateCoachSchema } from '@/lib/validators/coach'
import {
  getCoachService,
  updateCoachService,
} from '@/lib/coach/coach.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

// ── GET /api/admin/coaches/[id] ───────────────────────────────────────────────

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid coach ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const coachId = parsed.data.id

    // 2. Call service — throws NOT_FOUND if coach does not exist
    const coach = await getCoachService(coachId)

    // 3. Return response — serialize Prisma.Decimal monthlyFee to string
    return successResponse(
      {
        id:             coach.id,
        fullName:       coach.fullName,
        phone:          coach.phone,
        specialization: coach.specialization,
        joiningDate:    coach.joiningDate,
        createdAt:      coach.createdAt,
        updatedAt:      coach.updatedAt,
        user:           coach.user,
        batches: coach.batches.map((batch) => ({
          id:         batch.id,
          name:       batch.name,
          schedule:   batch.schedule,
          isActive:   batch.isActive,
          monthlyFee: batch.monthlyFee.toString(),
          sport:      batch.sport,
        })),
      },
      'Coach retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

// ── PUT /api/admin/coaches/[id] ───────────────────────────────────────────────
// Updatable fields: fullName, phone, specialization
// Non-updatable fields (enforced at validator + service):
//   username    — locked at creation
//   role        — always COACH
//   userId      — system field
//   joiningDate — system field

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid coach ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const coachId = parsed.data.id

    // 2. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 3. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    // 4. Validate body — only allowed fields pass through
    const bodyParsed = updateCoachSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    const updated = await updateCoachService(coachId, bodyParsed.data, adminUserId)

    // 6. Return response — serialize Prisma.Decimal monthlyFee to string
    return successResponse(
      {
        id:             updated.id,
        fullName:       updated.fullName,
        phone:          updated.phone,
        specialization: updated.specialization,
        joiningDate:    updated.joiningDate,
        createdAt:      updated.createdAt,
        updatedAt:      updated.updatedAt,
        user:           updated.user,
        batches: updated.batches.map((batch) => ({
          id:         batch.id,
          name:       batch.name,
          schedule:   batch.schedule,
          isActive:   batch.isActive,
          monthlyFee: batch.monthlyFee.toString(),
          sport:      batch.sport,
        })),
      },
      'Coach updated successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}