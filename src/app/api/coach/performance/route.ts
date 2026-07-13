// src/app/api/coach/performance/route.ts
// GET  /api/coach/performance — paginated list of evaluations recorded by this coach
// POST /api/coach/performance — record a new evaluation for a student
// Coach only. Role enforcement handled by middleware (ROLE_ROUTES '/api/coach' → ['COACH']).
// Coach identity resolved from x-user-id header (User.id) — never from params/body.
// Replaces the 501 stub from the Phase 6.3 audit.
// No business logic here — all work is in performance.service.ts.

import { NextRequest } from 'next/server'
import {
  createPerformanceSchema,
  listPerformanceSchema,
} from '@/lib/validators/performance'
import {
  createPerformanceService,
  getCoachPerformanceService,
} from '@/lib/performance/performance.service'
import { handleApiError, Errors } from '@/lib/errors'
import { successResponse, createdResponse } from '@/lib/response'

// ── GET /api/coach/performance ───────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract coach User.id from header — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw Errors.UNAUTHORIZED()
    }

    // 2. Extract query params — all arrive as strings; schema handles coercion
    const { searchParams } = request.nextUrl
    const query = {
      page:      searchParams.get('page')      ?? undefined,
      limit:     searchParams.get('limit')     ?? undefined,
      studentId: searchParams.get('studentId') ?? undefined,
      search:    searchParams.get('search')    ?? undefined,
    }

    // 3. Validate query params — throw so handleApiError handles all failures uniformly
    const parsed = listPerformanceSchema.safeParse(query)
    if (!parsed.success) {
      throw Errors.VALIDATION_ERROR(
        parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if the studentId filter refers to no Student
    //    — throws FORBIDDEN (403) if the studentId filter is not assigned to this coach
    const result = await getCoachPerformanceService(userId, parsed.data)

    // 5. Return response — service already returns the correct { performances, pagination } shape
    return successResponse(result, 'Performance records retrieved successfully')

  } catch (error) {
    return handleApiError(error)
  }
}

// ── POST /api/coach/performance ──────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // 1. Extract coach User.id from header — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw Errors.UNAUTHORIZED()
    }

    // 2. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw Errors.VALIDATION_ERROR('Invalid JSON body')
    }

    // 3. Validate body
    const parsed = createPerformanceSchema.safeParse(body)
    if (!parsed.success) {
      throw Errors.VALIDATION_ERROR(
        parsed.error.issues[0]?.message ?? 'Validation failed'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if the Coach or Student does not exist
    //    — throws FORBIDDEN (403) if the student is not in one of this coach's active batches
    //    — throws ALREADY_EXISTS (409) if an evaluation for this student/coach/date already exists
    const created = await createPerformanceService(userId, parsed.data)

    // 5. Return 201 Created
    return createdResponse(created, 'Performance evaluation recorded successfully')

  } catch (error) {
    return handleApiError(error)
  }
}