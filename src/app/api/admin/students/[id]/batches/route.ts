// src/app/api/admin/students/[id]/batches/route.ts
// POST /api/admin/students/[id]/batches
// Admin only — assigns a student to an additional sport/batch they are not
// currently enrolled in. Additive only; does not modify existing
// assignments. No business logic here — all work is in student.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { assignBatchSchema } from '@/lib/validators/student'
import { assignStudentBatchService } from '@/lib/student/student.service'
import { handleApiError, AppError } from '@/lib/errors'
import { createdResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Invalid student ID',
        400,
        'VALIDATION_ERROR'
      )
    }

    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    const bodyParsed = assignBatchSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    const result = await assignStudentBatchService(
      parsed.data.id,
      bodyParsed.data,
      adminUserId
    )

    return createdResponse(result, 'Student assigned to batch successfully')

  } catch (error) {
    return handleApiError(error)
  }
}