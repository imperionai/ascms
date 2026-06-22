// src/app/api/auth/me/route.ts

import { NextRequest } from 'next/server'
import { getMeService, AuthServiceError } from '@/lib/auth/auth.service'
import { successResponse, errorResponse, serverErrorResponse } from '@/lib/response'

export async function GET(request: NextRequest) {
  try {
    // 1. Get userId from header injected by proxy.ts middleware
    const userIdHeader = request.headers.get('x-user-id')
    if (!userIdHeader) {
      return errorResponse('Unauthorized', 401)
    }

    const userId = parseInt(userIdHeader, 10)
    if (isNaN(userId)) {
      return errorResponse('Unauthorized', 401)
    }

    // 2. Fetch current user from DB
    const user = await getMeService(userId)

    return successResponse(user, 'User retrieved successfully')

  } catch (error) {
    if (error instanceof AuthServiceError) {
      return errorResponse(error.message, error.statusCode)
    }
    console.error('[GET /api/auth/me]', error)
    return serverErrorResponse('An unexpected error occurred')
  }
}