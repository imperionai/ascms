// src/app/api/admin/students/route.ts
// GET /api/admin/students
// Admin only — returns paginated list of students with optional filters.
// Role enforcement handled by middleware (ROLE_ROUTES '/api/admin' → ['ADMIN']).
// No business logic here — all work is in student.service.ts.

import { NextRequest } from 'next/server'
import { listStudentsSchema } from '@/lib/validators/student'
import { listStudentsService } from '@/lib/student/student.service'
import { handleApiError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

export async function GET(request: NextRequest) {
  try {
    // 1. Parse query params
    const { searchParams } = request.nextUrl
    const query = {
      page:    searchParams.get('page')    ?? undefined,
      limit:   searchParams.get('limit')   ?? undefined,
      status:  searchParams.get('status')  ?? undefined,
      search:  searchParams.get('search')  ?? undefined,
      sportId: searchParams.get('sportId') ?? undefined,
      batchId: searchParams.get('batchId') ?? undefined,
    }

    // 2. Validate query params
    const parsed = listStudentsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listStudentsService(parsed.data)

    // 4. Map response — activeBatches replaces the old singular currentBatch/
    //    currentSport, since a student can now hold several at once.
    const students = result.students.map((student) => ({
      id:            student.id,
      fullName:      student.fullName,
      gender:        student.gender,
      phone:         student.phone,
      joiningDate:   student.joiningDate,
      user:          student.user,
      activeBatches: student.studentBatches.map((sb) => ({
        id:   sb.batch.id,
        name: sb.batch.name,
        sport: sb.batch.sport,
      })),
    }))

    // 5. Return response
    return successResponse(
      {
        students,
        pagination: result.pagination,
      },
      'Students retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}