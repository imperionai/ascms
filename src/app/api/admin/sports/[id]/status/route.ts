// src/app/api/admin/sports/[id]/status/route.ts
// PATCH /api/admin/sports/[id]/status
// Admin only — activates or deactivates a sport.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
//
// Deactivate: sets Sport.isActive = false only.
// Activate:   sets Sport.isActive = true only.
// Does NOT cascade to Batch or RegistrationRequest.
// No business logic here — all work is in sport.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { sportStatusSchema } from '@/lib/validators/sport'
import { updateSportStatusService } from '@/lib/sports/sport.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid sport ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const sportId = parsed.data.id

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

    // 4. Validate body — only true or false allowed
    const bodyParsed = sportStatusSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if sport does not exist
    //    — throws AppError (409) if already in requested status
    const result = await updateSportStatusService(
      sportId,
      bodyParsed.data,
      adminUserId
    )

    // 6. Return success
    const message = bodyParsed.data.isActive
      ? 'Sport activated successfully'
      : 'Sport deactivated successfully'

    return successResponse(
      {
        sportId: result.sportId,
        isActive: result.isActive,
      },
      message
    )

  } catch (error) {
    return handleApiError(error)
  }
}