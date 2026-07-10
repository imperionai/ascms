// src/app/api/admin/students/[id]/batch/route.ts
// PATCH /api/admin/students/[id]/batch
// Admin only — transfers ONE specific active sport/batch assignment
// (fromBatchId) to a new batch (toBatchId). A student can hold several
// active assignments at once (multi-sport) — see transferStudentBatchService
// in student.service.ts for the full transaction detail.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in student.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { batchTransferSchema } from '@/lib/validators/student'
import { transferStudentBatchService } from '@/lib/student/student.service'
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

    // 4. Validate body — now requires fromBatchId + toBatchId
    const bodyParsed = batchTransferSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    //    — throws NOT_FOUND (404) if target batch does not exist
    //    — throws VALIDATION_ERROR (400) if no active assignment on fromBatchId
    //    — throws ALREADY_EXISTS (409) if fromBatchId === toBatchId
    //    — throws VALIDATION_ERROR (400) if sport inactive, batch inactive, or batch full
    const result = await transferStudentBatchService(
      studentId,
      bodyParsed.data,
      adminUserId
    )

    // 6. Return success
    return successResponse(
      {
        studentId:   result.studentId,
        fromBatchId: result.fromBatchId,
        toBatchId:   result.toBatchId,
      },
      'Student transferred to new batch successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}