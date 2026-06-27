// src/app/api/admin/reports/batches/route.ts
// GET /api/admin/reports/batches — batch occupancy and utilisation reports
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { batchReportSchema } from '@/lib/validators/report'
import { getBatchReport }   from '@/lib/reports/report.service'
import { handleApiError }    from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/reports/batches ─────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      type:    searchParams.get('type')    ?? undefined,
      sportId: searchParams.get('sportId') ?? undefined,
      coachId: searchParams.get('coachId') ?? undefined,
    }

    const parsed = batchReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const result = await getBatchReport(parsed.data)

    return successResponse(
      {
        type: result.type,
        batches: result.batches.map((b) => ({
          id:           b.id,
          name:         b.name,
          sport:        b.sport,
          coach:        b.coach,
          maxCapacity:  b.maxCapacity,
          currentCount: b.currentCount,
          occupancy:    b.occupancy,
          monthlyFee:   b.monthlyFee.toString(),
          isActive:     b.isActive,
        })),
      },
      'Batch report retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}