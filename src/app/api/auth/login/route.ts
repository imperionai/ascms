// src/app/api/auth/login/route.ts

import { NextRequest } from 'next/server'
import { loginSchema } from '@/lib/validators/auth'
import { loginService, AuthServiceError } from '@/lib/auth/auth.service'
import { setRefreshTokenCookie } from '@/lib/auth/session'
import {
  successResponse,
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

    // 2. Validate input — loginSchema transforms username to lowercase
    const parsed = loginSchema.safeParse(body)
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

    // 4. Call service
    const result = await loginService(parsed.data, meta)

    // 5. Set refresh token in HttpOnly cookie
    await setRefreshTokenCookie(result.refreshToken)

    // 6. Return access token and user — never return the refresh token in body
    return successResponse(
      {
        accessToken: result.accessToken,
        user:        result.user,
      },
      'Login successful'
    )

  } catch (error) {
    if (error instanceof AuthServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/auth/login]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}