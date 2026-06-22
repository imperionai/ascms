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
      page:   searchParams.get('page')   ?? undefined,
      limit:  searchParams.get('limit')  ?? undefined,
      status: searchParams.get('status') ?? undefined,
      search: searchParams.get('search') ?? undefined,
    }

    // 2. Validate query params
    const parsed = listStudentsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listStudentsService(parsed.data)

    // 4. Map response — studentBatches[0] may not exist
    const students = result.students.map((student) => ({
      id:           student.id,
      fullName:     student.fullName,
      gender:       student.gender,
      phone:        student.phone,
      joiningDate:  student.joiningDate,
      user:         student.user,
      currentBatch: student.studentBatches[0]?.batch ?? null,
      currentSport: student.studentBatches[0]?.batch?.sport ?? null,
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