// src/app/api/admin/reports/payments/route.ts
// GET /api/admin/reports/payments — payment analytics and revenue trends
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { paymentReportSchema } from '@/lib/validators/report'
import { getPaymentReport }   from '@/lib/reports/report.service'
import { handleApiError }      from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/reports/payments ────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      type: searchParams.get('type') ?? undefined,
      from: searchParams.get('from') ?? undefined,
      to:   searchParams.get('to')   ?? undefined,
      year: searchParams.get('year') ?? undefined,
    }

    const parsed = paymentReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const result = await getPaymentReport(parsed.data)

    return successResponse(
      {
        type: result.type,
        summary: {
          totalOnline:  result.summary.totalOnline?.toString()  ?? '0',
          totalOffline: result.summary.totalOffline?.toString() ?? '0',
          countOnline:  result.summary.countOnline,
          countOffline: result.summary.countOffline,
          grandTotal:   result.summary.grandTotal.toString(),
        },
        trend: result.trend.map((t) => ({
          label:  t.label,
          amount: t.amount.toString(),
          count:  t.count,
        })),
      },
      'Payment report retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}