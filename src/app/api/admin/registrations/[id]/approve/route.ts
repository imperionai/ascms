// src/app/api/admin/registrations/[id]/approve/route.ts
// POST /api/admin/registrations/[id]/approve
// Admin only — approves a pending registration request.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in registration.service.ts.

import { NextRequest } from 'next/server'
import {
  approveRegistrationService,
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

    // 3. Call service
    const result = await approveRegistrationService(
      registrationRequestId,
      adminUserId
    )

    // 4. Return success
    return successResponse(
      {
        registrationRequestId: result.registrationRequestId,
        userId:                result.userId,
        studentId:             result.studentId,
        username:              result.username,
      },
      'Registration approved successfully'
    )

  } catch (error) {
    if (error instanceof RegistrationServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/admin/registrations/[id]/approve]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}