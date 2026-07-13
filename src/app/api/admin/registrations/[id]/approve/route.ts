// src/app/api/admin/registrations/[id]/approve/route.ts
// POST /api/admin/registrations/[id]/approve
// Admin only — approves a pending registration request.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in registration.service.ts.
//
// Phase 8 refinement: body is now optional. When present, it carries the
// admin's complete resolved batchSelections list — sent only when retrying
// approval after one or more originally-selected batches became unavailable
// (see BatchUnavailableError). The common case (nothing changed) sends no
// body at all, exactly as before.

import { NextRequest } from 'next/server'
import { approveRegistrationSchema } from '@/lib/validators/registration'
import {
  approveRegistrationService,
  RegistrationServiceError,
  BatchUnavailableError,
} from '@/lib/registration/registration.service'
import {
  successResponse,
  errorResponse,
  serverErrorResponse,
} from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const registrationRequestId = parseInt(id, 10)

    if (isNaN(registrationRequestId) || registrationRequestId <= 0) {
      return errorResponse('Invalid registration request ID', 400)
    }

    // 2. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      return errorResponse('Unauthorized', 401)
    }

    // 3. Parse optional body — no body at all is the common, valid case
    let rawBody: unknown = {}
    const bodyText = await request.text()
    if (bodyText) {
      try {
        rawBody = JSON.parse(bodyText)
      } catch {
        return errorResponse('Invalid JSON body', 400)
      }
    }

    const parsed = approveRegistrationSchema.safeParse(rawBody)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Validation failed'
      return errorResponse(message, 400)
    }

    // 4. Call service
    const result = await approveRegistrationService(
      registrationRequestId,
      adminUserId,
      parsed.data.batchSelections
    )

    // 5. Return success
    return successResponse(
      {
        registrationRequestId: result.registrationRequestId,
        userId:                result.userId,
        studentId:             result.studentId,
        username:              result.username,
        feeRecordsCreated:     result.feeRecordsCreated,
      },
      'Registration approved successfully'
    )

  } catch (error) {
    // BatchUnavailableError extends RegistrationServiceError — check first,
    // since it needs its structured unavailableBatches list included in the
    // response body for the frontend to render replacement selectors.
    if (error instanceof BatchUnavailableError) {
      return errorResponse(error.message, error.statusCode, {
        unavailableBatches: error.unavailableBatches,
      })
    }
    if (error instanceof RegistrationServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/admin/registrations/[id]/approve]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}