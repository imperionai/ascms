// src/app/api/admin/batches/route.ts
// GET  /api/admin/batches — paginated list of batches with optional filters
// POST /api/admin/batches — create new batch
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in batch.service.ts.

import { NextRequest } from 'next/server'
import { listBatchesSchema, createBatchSchema } from '@/lib/validators/batch'
import {
  listBatchesService,
  createBatchService,
} from '@/lib/batch/batch.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, createdResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/batches ────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract query params — all arrive as strings; schema handles coercion
    const { searchParams } = request.nextUrl
    const query = {
      page:     searchParams.get('page')     ?? undefined,
      limit:    searchParams.get('limit')    ?? undefined,
      isActive: searchParams.get('isActive') ?? undefined,
      sportId:  searchParams.get('sportId')  ?? undefined,
      search:   searchParams.get('search')   ?? undefined,
    }

    // 2. Validate query params
    const parsed = listBatchesSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listBatchesService(parsed.data)

    // 4. Return response — serialize Prisma.Decimal monthlyFee to string
    return successResponse(
      {
        batches: result.batches.map((batch) => ({
          id:           batch.id,
          name:         batch.name,
          schedule:     batch.schedule,
          maxCapacity:  batch.maxCapacity,
          currentCount: batch.currentCount,
          monthlyFee:   batch.monthlyFee.toString(),
          isActive:     batch.isActive,
          createdAt:    batch.createdAt,
          sport:        batch.sport,
          coach:        batch.coach,
        })),
        pagination: result.pagination,
      },
      'Batches retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

// ── POST /api/admin/batches ───────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // 1. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    // 3. Validate body
    const parsed = createBatchSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if sport or coach does not exist
    //    — throws AppError (400) if sport is inactive
    const result = await createBatchService(parsed.data, adminUserId)

    // 5. Return 201 Created — CreateBatchResult contains only id and name
    return createdResponse(
      {
        id:   result.id,
        name: result.name,
      },
      'Batch created successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}