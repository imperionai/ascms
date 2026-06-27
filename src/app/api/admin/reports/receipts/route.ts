// src/app/api/admin/reports/receipts/route.ts
// GET /api/admin/reports/receipts — receipt and delivery analytics
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { receiptReportSchema } from '@/lib/validators/report'
import { getReceiptReport }   from '@/lib/reports/report.service'
import { handleApiError }      from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/reports/receipts ────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const query = {
      type: searchParams.get('type') ?? undefined,
      from: searchParams.get('from') ?? undefined,
      to:   searchParams.get('to')   ?? undefined,
    }

    const parsed = receiptReportSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    const result = await getReceiptReport(parsed.data)

    return successResponse(
      {
        type:            result.type,
        total:           result.total,
        pdfGenerated:    result.pdfGenerated,
        pdfPending:      result.pdfPending,
        whatsappSent:    result.whatsappSent,
        whatsappPending: result.whatsappPending,
      },
      'Receipt report retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}