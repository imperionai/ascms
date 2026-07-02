// src/app/api/admin/sports/[id]/route.ts
// PUT /api/admin/sports/[id] — update allowed sport fields
// Admin only. Role enforcement handled by middleware.
// No GET endpoint — sport detail not needed for frontend list edit dialogs.
// No business logic here — all work is in sport.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { updateSportSchema } from '@/lib/validators/sport'
import { updateSportService } from '@/lib/sports/sport.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

// ── PUT /api/admin/sports/[id] ────────────────────────────────────────────────
// Updatable fields: name, description
// Non-updatable fields (enforced at validator + service):
//   isActive — managed exclusively by the status route

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

    // 4. Validate body — only allowed fields pass through
    //    — throws if no fields provided (refine check)
    //    — throws if name duplicated (case-insensitive, excluding current sport)
    const bodyParsed = updateSportSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if sport does not exist
    //    — throws ALREADY_EXISTS (409) if new name is taken by another sport
    const updated = await updateSportService(sportId, bodyParsed.data, adminUserId)

    // 6. Return response
    return successResponse(
      updated,
      'Sport updated successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}