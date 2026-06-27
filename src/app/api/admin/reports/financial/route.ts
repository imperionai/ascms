// src/app/api/admin/reports/financial/route.ts
// GET /api/admin/reports/financial — financial collections report by period
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { financialReportSchema } from '@/lib/validators/report'
import { getFinancialReport }   from '@/lib/reports/report.service'
import { handleApiError }        from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/reports/financial ───────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      period: searchParams.get('period') ?? undefined,
      year:   searchParams.get('year')   ?? undefined,
      month:  searchParams.get('month')  ?? undefined,
      from:   searchParams.get('from')   ?? undefined,
      to:     searchParams.get('to')     ?? undefined,
    }

    const parsed = financialReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const result = await getFinancialReport(parsed.data)

    return successResponse(
      {
        period: result.period,
        from:   result.from,
        to:     result.to,
        summary: {
          totalAmount: result.summary.totalAmount.toString(),
          count:       result.summary.count,
        },
        breakdown: result.breakdown.map((b) => ({
          label:   b.label,
          amount:  b.amount.toString(),
          count:   b.count,
          online:  b.online.toString(),
          offline: b.offline.toString(),
        })),
      },
      'Financial report retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}