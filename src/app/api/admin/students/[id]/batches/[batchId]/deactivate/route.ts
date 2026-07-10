// src/app/api/admin/students/[id]/batches/[batchId]/deactivate/route.ts
// PATCH /api/admin/students/[id]/batches/[batchId]/deactivate
// Admin only — ends a student's assignment to one specific sport/batch.
// batchId refers to Batch.id (not the StudentBatch join-row id), matching
// the convention already used by /batch (transfer). Historical payments,
// receipts, and performance remain untouched. No business logic here — all
// work is in student.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { deactivateSportSchema } from '@/lib/validators/student'
import { deactivateStudentSportService } from '@/lib/student/student.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string; batchId: string }>
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, batchId } = await params

    const studentIdParsed = idParamSchema.safeParse({ id })
    if (!studentIdParsed.success) {
      throw new AppError(
        studentIdParsed.error.issues[0]?.message ?? 'Invalid student ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const batchIdParsed = idParamSchema.safeParse({ id: batchId })
    if (!batchIdParsed.success) {
      throw new AppError(
        batchIdParsed.error.issues[0]?.message ?? 'Invalid batch ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    let body: unknown = {}
    const bodyText = await request.text()
    if (bodyText) {
      try {
        body = JSON.parse(bodyText)
      } catch {
        throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
      }
    }

    const bodyParsed = deactivateSportSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    const result = await deactivateStudentSportService(
      studentIdParsed.data.id,
      batchIdParsed.data.id,
      bodyParsed.data,
      adminUserId
    )

    return successResponse(result, 'Student deactivated from this sport successfully')

  } catch (error) {
    return handleApiError(error)
  }
}