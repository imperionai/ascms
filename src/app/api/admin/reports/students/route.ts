// src/app/api/admin/reports/students/route.ts
// GET /api/admin/reports/students — student statistics and breakdowns
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in report.service.ts.
//
// Phase 8.1 Batch 8a: batch/sport (singular) replaced by activeBatches[] —
// every one of a student's active enrollments is represented, not just
// the first.

import { NextRequest } from 'next/server'
import { studentReportSchema } from '@/lib/validators/report'
import { getStudentReport }   from '@/lib/reports/report.service'
import { handleApiError }      from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/reports/students ────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      type:    searchParams.get('type')    ?? undefined,
      from:    searchParams.get('from')    ?? undefined,
      to:      searchParams.get('to')      ?? undefined,
      search:  searchParams.get('search')  ?? undefined,
      sportId: searchParams.get('sportId') ?? undefined,
      batchId: searchParams.get('batchId') ?? undefined,
    }

    const parsed = studentReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const result = await getStudentReport(parsed.data)

    return successResponse(
      {
        type:  result.type,
        total: result.total,
        students: result.students.map((s) => ({
          id:            s.id,
          fullName:      s.fullName,
          username:      s.username,
          phone:         s.phone,
          joiningDate:   s.joiningDate,
          status:        s.status,
          activeBatches: s.activeBatches,
          pendingFees:   s.pendingFees?.toString() ?? null,
        })),
      },
      'Student report retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}