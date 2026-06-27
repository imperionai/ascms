// src/app/api/admin/reports/export/route.ts
// GET /api/admin/reports/export — CSV export of any report type
// Admin only. Role enforcement handled by middleware.
// Returns text/csv with Content-Disposition attachment header.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { exportReportSchema } from '@/lib/validators/report'
import { exportReportCsv }   from '@/lib/reports/report.service'
import { handleApiError }     from '@/lib/errors'
import { errorResponse }      from '@/lib/response'

// ── GET /api/admin/reports/export ──────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      report:  searchParams.get('report')  ?? undefined,
      period:  searchParams.get('period')  ?? undefined,
      year:    searchParams.get('year')    ?? undefined,
      month:   searchParams.get('month')   ?? undefined,
      from:    searchParams.get('from')    ?? undefined,
      to:      searchParams.get('to')      ?? undefined,
      type:    searchParams.get('type')    ?? undefined,
      sportId: searchParams.get('sportId') ?? undefined,
      coachId: searchParams.get('coachId') ?? undefined,
    }

    const parsed = exportReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const { csv, filename } = await exportReportCsv(parsed.data)

    // Return raw CSV — not using successResponse (different Content-Type)
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type':        'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control':       'no-store',
      },
    })

  } catch (error) {
    return handleApiError(error)
  }
}