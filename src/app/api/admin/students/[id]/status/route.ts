// src/app/api/admin/students/[id]/status/route.ts
// PATCH /api/admin/students/[id]/status
// Admin only — deactivates or reactivates a student.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
//
// Deactivate: sets User.status = INACTIVE only.
// Reactivate: sets User.status = ACTIVE only.
// Neither operation modifies StudentBatch, Batch counts, or FeeRecords.
// No business logic here — all work is in student.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { studentStatusSchema } from '@/lib/validators/student'
import { updateStudentStatusService } from '@/lib/student/student.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    // 1. Resolve and validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid student ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const studentId = parsed.data.id

    // 2. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 3. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    // 4. Validate body — only ACTIVE or INACTIVE allowed
    //    SUSPENDED is intentionally excluded from studentStatusSchema
    const bodyParsed = studentStatusSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if student does not exist
    //    — throws AppError (409) if already in requested status
    const result = await updateStudentStatusService(
      studentId,
      bodyParsed.data,
      adminUserId
    )

    // 6. Return success
    const message = bodyParsed.data.status === 'ACTIVE'
      ? 'Student reactivated successfully'
      : 'Student deactivated successfully'

    return successResponse(
      {
        studentId: result.studentId,
        status:    result.status,
      },
      message
    )

  } catch (error) {
    return handleApiError(error)
  }
}