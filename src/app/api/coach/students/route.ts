// src/app/api/coach/students/route.ts
// GET /api/coach/students
// Coach only — returns all active students across coach's active batches.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/coach' → ['COACH']).
// Coach identity resolved from x-user-id header (User.id) — never from params.
// No business logic here — all work is in coach.service.ts.

import { NextRequest } from 'next/server'
import { getCoachStudentsService } from '@/lib/coach/coach.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

export async function GET(request: NextRequest) {
  try {
    // 1. Extract coach User.id from header — set by middleware after JWT verification
    //    Never accept coachId from params — identity always resolved from JWT
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Call service — resolves Coach from userId internally
    //    throws NOT_FOUND if no Coach record exists for this userId
    const result = await getCoachStudentsService(userId)

    // 3. Return response
    return successResponse(
      { students: result.students },
      'Students retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}