// src/app/api/admin/coaches/[id]/status/route.ts
// PATCH /api/admin/coaches/[id]/status
// Admin only — deactivates or reactivates a coach.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
//
// Deactivate: sets User.status = INACTIVE only.
// Reactivate: sets User.status = ACTIVE only.
// Does NOT modify Batch.coachId, Batch.isActive, StudentBatch, or Batch.currentCount.
// No business logic here — all work is in coach.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { coachStatusSchema } from '@/lib/validators/coach'
import { updateCoachStatusService } from '@/lib/coach/coach.service'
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

    // 4. Validate body — only ACTIVE or INACTIVE allowed
    //    SUSPENDED intentionally excluded from coachStatusSchema
    const bodyParsed = coachStatusSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if coach does not exist
    //    — throws AppError (409) if already in requested status
    const result = await updateCoachStatusService(
      coachId,
      bodyParsed.data,
      adminUserId
    )

    // 6. Return success
    const message = bodyParsed.data.status === 'ACTIVE'
      ? 'Coach reactivated successfully'
      : 'Coach deactivated successfully'

    return successResponse(
      {
        coachId: result.coachId,
        status:  result.status,
      },
      message
    )

  } catch (error) {
    return handleApiError(error)
  }
}