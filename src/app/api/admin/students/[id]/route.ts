// src/app/api/admin/students/[id]/route.ts
// GET /api/admin/students/[id]  — complete student profile
// PUT /api/admin/students/[id]  — update allowed student fields
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in student.service.ts.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { updateStudentSchema } from '@/lib/validators/student'
import {
  getStudentService,
  updateStudentService,
} from '@/lib/student/student.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

interface RouteParams {
  params: Promise<{ id: string }>
}

// ── GET /api/admin/students/[id] ──────────────────────────────────────────────

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    // 2. Call service — throws NOT_FOUND if student does not exist
    const student = await getStudentService(studentId)

    // 3. Split studentBatches into active assignments + history — a student
    //    can now hold several active assignments at once (multi-sport).
    const activeBatches = student.studentBatches
      .filter((sb) => sb.isActive)
      .map((sb) => ({
        id:       sb.id,
        joinedAt: sb.joinedAt,
        batch: {
          id:    sb.batch.id,
          name:  sb.batch.name,
          sport: sb.batch.sport,
          coach: sb.batch.coach,
        },
      }))

    const batchHistory = student.studentBatches
      .filter((sb) => !sb.isActive)
      .map((sb) => ({
        id:                 sb.id,
        joinedAt:           sb.joinedAt,
        leftAt:             sb.leftAt,
        deactivationReason: sb.deactivationReason,
        deactivatedAt:      sb.deactivatedAt,
        batch: {
          id:    sb.batch.id,
          name:  sb.batch.name,
          sport: sb.batch.sport,
          coach: sb.batch.coach,
        },
      }))

    // 4. Return response
    return successResponse(
      {
        id:            student.id,
        fullName:      student.fullName,
        gender:        student.gender,
        phone:         student.phone,
        address:       student.address,
        guardianName:  student.guardianName,
        guardianPhone: student.guardianPhone,
        joiningDate:   student.joiningDate,
        updatedAt:     student.updatedAt,
        user:          student.user,
        activeBatches,
        batchHistory,
      },
      'Student retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

// ── PUT /api/admin/students/[id] ──────────────────────────────────────────────
// Updatable fields: fullName, phone, address, guardianName, guardianPhone
// Non-updatable fields (enforced at validator + service):
//   username    — locked at registration
//   gender      — locked at registration
//   userId      — system field
//   joiningDate — system field

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

    // 4. Validate body — only allowed fields pass through
    const bodyParsed = updateStudentSchema.safeParse(body)
    if (!bodyParsed.success) {
      throw new AppError(
        bodyParsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 5. Call service
    const updated = await updateStudentService(studentId, bodyParsed.data, adminUserId)

    // 6. Map active batches — no history on PUT, same convention as before
    const activeBatches = updated.studentBatches.map((sb) => ({
      id:       sb.id,
      joinedAt: sb.joinedAt,
      batch: {
        id:    sb.batch.id,
        name:  sb.batch.name,
        sport: sb.batch.sport,
        coach: sb.batch.coach,
      },
    }))

    // 7. Return response
    return successResponse(
      {
        id:            updated.id,
        fullName:      updated.fullName,
        gender:        updated.gender,
        phone:         updated.phone,
        address:       updated.address,
        guardianName:  updated.guardianName,
        guardianPhone: updated.guardianPhone,
        joiningDate:   updated.joiningDate,
        updatedAt:     updated.updatedAt,
        user:          updated.user,
        activeBatches,
      },
      'Student updated successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}