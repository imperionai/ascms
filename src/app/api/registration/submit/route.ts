// src/app/api/registration/submit/route.ts
// POST /api/registration/submit
// Accepts a new student registration request.
// No business logic here — all validation and DB work is in registration.service.ts.
// Mirrors src/app/api/auth/login/route.ts structure exactly.

import { NextRequest } from 'next/server'
import { registrationRequestSchema } from '@/lib/validators/registration'
import {
  submitRegistrationService,
  RegistrationServiceError,
} from '@/lib/registration/registration.service'
import {
  createdResponse,
  errorResponse,
  serverErrorResponse,
} from '@/lib/response'

export async function POST(request: NextRequest) {
  try {
    // 1. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    // 2. Validate input — schema transforms username to lowercase
    const parsed = registrationRequestSchema.safeParse(body)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Validation failed'
      return errorResponse(message, 400)
    }

    // 3. Extract request metadata for audit logging
    const meta = {
      ipAddress: request.headers.get('x-forwarded-for')
                 ?? request.headers.get('x-real-ip')
                 ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    }

    // 4. Call service — all business logic lives there
    const result = await submitRegistrationService(parsed.data, meta)

    // 5. Return 201 Created
    return createdResponse(
      {
        id:       result.id,
        username: result.username,
      },
      'Registration request submitted successfully. Please wait for admin approval.'
    )

  } catch (error) {
    if (error instanceof RegistrationServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/registration/submit]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}