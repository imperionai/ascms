// src/app/api/admin/sports/route.ts
// GET  /api/admin/sports — paginated list of sports with optional filters
// POST /api/admin/sports — create new sport
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in sport.service.ts.

import { NextRequest } from 'next/server'
import { listSportsSchema, createSportSchema } from '@/lib/validators/sport'
import {
  listSportsService,
  createSportService,
} from '@/lib/sports/sport.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, errorResponse, createdResponse } from '@/lib/response'

export async function GET(request: NextRequest) {
  try {
    // 1. Parse query params
    const { searchParams } = request.nextUrl
    const query = {
      page:     searchParams.get('page')     ?? undefined,
      limit:    searchParams.get('limit')    ?? undefined,
      isActive: searchParams.get('isActive') ?? undefined,
      search:   searchParams.get('search')   ?? undefined,
    }

    // 2. Validate query params
    const parsed = listSportsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listSportsService(parsed.data)

    // 4. Return response
    return successResponse(
      {
        sports:     result.sports,
        pagination: result.pagination,
      },
      'Sports retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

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
    const parsed = createSportSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws ALREADY_EXISTS (409) if sport name is taken (case-insensitive)
    const result = await createSportService(parsed.data, adminUserId)

    // 5. Return response
    return createdResponse(
      result,
      'Sport created successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}