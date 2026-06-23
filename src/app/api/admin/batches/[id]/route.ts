// src/app/api/admin/batches/[id]/route.ts
// GET /api/admin/batches/[id] — full batch detail with enrolled students
// PUT /api/admin/batches/[id] — update allowed batch fields
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in batch.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { updateBatchSchema } from '@/lib/validators/batch'
import {
  getBatchService,
  updateBatchService,
} from '@/lib/batch/batch.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

// ── GET /api/admin/batches/[id] ───────────────────────────────────────────────

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid batch ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const batchId = parsed.data.id

    // 2. Call service — throws NOT_FOUND if batch does not exist
    const batch = await getBatchService(batchId)

    // 3. Return response — serialize Prisma.Decimal monthlyFee to string
    return successResponse(
      {
        id:           batch.id,
        name:         batch.name,
        schedule:     batch.schedule,
        maxCapacity:  batch.maxCapacity,
        currentCount: batch.currentCount,
        monthlyFee:   batch.monthlyFee.toString(),
        isActive:     batch.isActive,
        createdAt:    batch.createdAt,
        updatedAt:    batch.updatedAt,
        sport:        batch.sport,
        coach:        batch.coach,
        enrolledStudents: batch.enrolledStudents,
      },
      'Batch retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

// ── PUT /api/admin/batches/[id] ───────────────────────────────────────────────
// Updatable fields: name, coachId, schedule, maxCapacity, monthlyFee
// Locked fields (enforced at validator + service):
//   sportId     — locked at creation
//   currentCount — read-only, owned by registration + transfer flows
//   isActive    — managed exclusively by the status route

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid batch ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const batchId = parsed.data.id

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
    //    — throws if no fields provided (refine check)
    //    — throws if maxCapacity < 1
    const bodyParsed = updateBatchSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if batch does not exist
    //    — throws NOT_FOUND (404) if new coachId does not exist
    //    — throws AppError (400) if maxCapacity < currentCount
    const updated = await updateBatchService(batchId, bodyParsed.data, adminUserId)

    // 6. Return response — serialize Prisma.Decimal monthlyFee to string
    return successResponse(
      {
        id:           updated.id,
        name:         updated.name,
        schedule:     updated.schedule,
        maxCapacity:  updated.maxCapacity,
        currentCount: updated.currentCount,
        monthlyFee:   updated.monthlyFee.toString(),
        isActive:     updated.isActive,
        createdAt:    updated.createdAt,
        updatedAt:    updated.updatedAt,
        sport:        updated.sport,
        coach:        updated.coach,
        enrolledStudents: updated.enrolledStudents,
      },
      'Batch updated successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}