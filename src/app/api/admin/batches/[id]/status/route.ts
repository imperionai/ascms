// src/app/api/admin/batches/[id]/status/route.ts
// PATCH /api/admin/batches/[id]/status — activate or deactivate a batch
// Admin only. Role enforcement handled by middleware.
//
// Activate:   sets Batch.isActive = true only.
// Deactivate: sets Batch.isActive = false only.
// Does NOT modify StudentBatch records, currentCount, or RegistrationRequests.
// Existing students remain linked per FINAL_REQUIREMENTS.
// No business logic here — all work is in batch.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { batchStatusSchema } from '@/lib/validators/batch'
import { updateBatchStatusService } from '@/lib/batch/batch.service'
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

    // 4. Validate body — isActive must be a boolean
    const bodyParsed = batchStatusSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if batch does not exist
    //    — throws AppError (409) if batch already in requested state
    const result = await updateBatchStatusService(batchId, bodyParsed.data, adminUserId)

    // 6. Return success — message reflects the new state
    const message = bodyParsed.data.isActive
      ? 'Batch activated successfully'
      : 'Batch deactivated successfully'

    return successResponse(
      {
        batchId:  result.batchId,
        isActive: result.isActive,
      },
      message
    )

  } catch (error) {
    return handleApiError(error)
  }
}