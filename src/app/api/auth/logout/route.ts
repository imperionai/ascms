// src/app/api/auth/logout/route.ts

import { NextRequest } from 'next/server'
import { logoutService, AuthServiceError } from '@/lib/auth/auth.service'
import { clearRefreshTokenCookie } from '@/lib/auth/session'
import { successResponse, errorResponse, serverErrorResponse } from '@/lib/response'

export async function POST(request: NextRequest) {
  try {
    // 1. Get userId from header injected by proxy.ts middleware
    //    proxy.ts sets x-user-id after verifying the access token
    const userIdHeader = request.headers.get('x-user-id')
    if (!userIdHeader) {
      return errorResponse('Unauthorized', 401)
    }

    const userId = parseInt(userIdHeader, 10)
    if (isNaN(userId)) {
      return errorResponse('Unauthorized', 401)
    }

    // 2. Extract metadata for audit log
    const meta = {
      ipAddress: request.headers.get('x-forwarded-for')
                 ?? request.headers.get('x-real-ip')
                 ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    }

    // 3. Write audit log via service
    await logoutService(userId, meta)

    // 4. Clear the refresh token cookie
    await clearRefreshTokenCookie()

    return successResponse(null, 'Logged out successfully')

  } catch (error) {
    if (error instanceof AuthServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/auth/logout]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}