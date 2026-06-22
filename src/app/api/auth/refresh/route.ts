// src/app/api/auth/refresh/route.ts

import { NextRequest } from 'next/server'
import { refreshService, AuthServiceError } from '@/lib/auth/auth.service'
import { getRefreshTokenCookie } from '@/lib/auth/session'
import { successResponse, errorResponse, serverErrorResponse } from '@/lib/response'

export async function POST(request: NextRequest) {
  try {
    // 1. Read refresh token from HttpOnly cookie
    //    This route is in proxy.ts PUBLIC_ROUTES so middleware does not
    //    require an access token to reach here — intentional, the access
    //    token is already expired when the client calls this endpoint
    const refreshToken = await getRefreshTokenCookie()

    if (!refreshToken) {
      return errorResponse('No refresh token found. Please log in again.', 401)
    }

    // 2. Verify token and check user status via service
    const result = await refreshService(refreshToken)

    // 3. Return new access token only — refresh token stays in cookie unchanged
    return successResponse(
      { accessToken: result.accessToken },
      'Token refreshed successfully'
    )

  } catch (error) {
    if (error instanceof AuthServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[POST /api/auth/refresh]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}