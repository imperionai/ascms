// src/app/api/admin/registrations/[id]/reject/route.ts
// POST /api/admin/registrations/[id]/reject
// Admin only — rejects a pending registration request.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in registration.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { rejectRegistrationSchema } from '@/lib/validators/registration'
import {
  rejectRegistrationService,
  RegistrationServiceError,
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
    const idParsed = idParamSchema.safeParse({ id })
    if (!idParsed.success) {
      const message = idParsed.error.issues[0]?.message ?? 'Invalid registration request ID'
      return errorResponse(message, 400)
    }
    const registrationRequestId = idParsed.data.id

    // 2. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      return errorResponse('Unauthorized', 401)
    }

    // 3. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    // 4. Validate body
    const parsed = rejectRegistrationSchema.safeParse(body)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Validation failed'
      return errorResponse(message, 400)
    }

    // 5. Call service
    const result = await rejectRegistrationService(
      registrationRequestId,
      adminUserId,
      parsed.data.rejectionReason
    )

    // 6. Return success
    return successResponse(
      { registrationRequestId: result.registrationRequestId },
      'Registration rejected successfully'
    )

  } catch (error) {
    if (error instanceof RegistrationServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/admin/registrations/[id]/reject]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}