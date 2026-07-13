// src/app/api/admin/registrations/route.ts
// GET /api/admin/registrations
// Admin only — returns paginated list of registration requests.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in registration.service.ts.

import { NextRequest } from 'next/server'
import { listRegistrationsSchema } from '@/lib/validators/registration'
import {
  listRegistrationsService,
  RegistrationServiceError,
} from '@/lib/registration/registration.service'
import {
  successResponse,
  errorResponse,
  serverErrorResponse,
} from '@/lib/response'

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
    const parsed = listRegistrationsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listRegistrationsService(parsed.data)

    // 4. Return response
    return successResponse(
      {
        registrations: result.registrations,
        pagination:    result.pagination,
      },
      'Registration requests retrieved successfully'
    )

  } catch (error) {
    if (error instanceof RegistrationServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[GET /api/admin/registrations]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}