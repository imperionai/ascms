// src/app/api/student/performance/route.ts
// GET /api/student/performance — paginated list of the authenticated student's own evaluations
// Student only. Role enforcement handled by middleware (ROLE_ROUTES '/api/student' → ['STUDENT']).
// Student identity resolved from x-user-id header (User.id) — never from params.
// Replaces the 501 stub from the Phase 6.3 audit.
// No business logic here — all work is in performance.service.ts.

import { NextRequest } from 'next/server'
import { listPerformanceSchema } from '@/lib/validators/performance'
import { getStudentPerformanceService } from '@/lib/performance/performance.service'
import { handleApiError, Errors } from '@/lib/errors'
import { successResponse } from '@/lib/response'

// ── GET /api/student/performance ─────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract student User.id from header — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw Errors.UNAUTHORIZED()
    }

    // 2. Extract query params — all arrive as strings; schema handles coercion
    //    Note: studentId is intentionally not read here — the service always
    //    scopes to the authenticated student's own records regardless of
    //    any studentId supplied in the query string.
    const { searchParams } = request.nextUrl
    const query = {
      page:  searchParams.get('page')  ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    }

    // 3. Validate query params — throw so handleApiError handles all failures uniformly
    const parsed = listPerformanceSchema.safeParse(query)
    if (!parsed.success) {
      throw Errors.VALIDATION_ERROR(
        parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if no Student record exists for this userId
    const result = await getStudentPerformanceService(userId, parsed.data)

    // 5. Return response — service already returns the correct { performances, pagination } shape
    return successResponse(result, 'Performance records retrieved successfully')

  } catch (error) {
    return handleApiError(error)
  }
}