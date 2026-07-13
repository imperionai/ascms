// src/app/api/admin/coaches/route.ts
// GET  /api/admin/coaches — paginated list of coaches with optional filters
// POST /api/admin/coaches — create new coach
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in coach.service.ts.

import { NextRequest } from 'next/server'
import { listCoachesSchema, createCoachSchema } from '@/lib/validators/coach'
import {
  listCoachesService,
  createCoachService,
} from '@/lib/coach/coach.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, errorResponse, createdResponse } from '@/lib/response'

export async function GET(request: NextRequest) {
  try {
    // 1. Parse query params
    const { searchParams } = request.nextUrl
    const query = {
      page:    searchParams.get('page')    ?? undefined,
      limit:   searchParams.get('limit')   ?? undefined,
      status:  searchParams.get('status')  ?? undefined,
      search:  searchParams.get('search')  ?? undefined,
      sportId: searchParams.get('sportId') ?? undefined,
      batchId: searchParams.get('batchId') ?? undefined,
    }

    // 2. Validate query params
    const parsed = listCoachesSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listCoachesService(parsed.data)

    // 4. Return response
    return successResponse(
      {
        coaches:    result.coaches,
        pagination: result.pagination,
      },
      'Coaches retrieved successfully'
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

    // 3. Validate body — username transformed to lowercase by schema
    const parsed = createCoachSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws AppError (409) if username already taken
    //    — creates User + Coach in single transaction
    const result = await createCoachService(parsed.data, adminUserId)

    // 5. Return 201 Created
    return createdResponse(
      {
        id:       result.id,
        userId:   result.userId,
        username: result.username,
      },
      'Coach created successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}