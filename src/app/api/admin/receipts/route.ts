// src/app/api/admin/receipts/route.ts
// GET /api/admin/receipts — paginated receipt list with optional filters
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in receipt.service.ts.
// Prisma.Decimal fields (payment.amount) serialized to string in this layer.
//
// Phase 8.1 Batch 8b: added search, sportId, batchId, status query params —
// status filters on the underlying FeeRecord's FeeStatus.

import { NextRequest } from 'next/server'
import { listReceiptsSchema } from '@/lib/validators/receipt'
import { listReceiptsService } from '@/lib/receipt/receipt.service'
import { handleApiError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/receipts ─────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract query params — all arrive as strings; schema handles coercion
    const { searchParams } = request.nextUrl
    const query = {
      page:      searchParams.get('page')      ?? undefined,
      limit:     searchParams.get('limit')     ?? undefined,
      studentId: searchParams.get('studentId') ?? undefined,
      sportId:   searchParams.get('sportId')   ?? undefined,
      batchId:   searchParams.get('batchId')   ?? undefined,
      search:    searchParams.get('search')    ?? undefined,
      year:      searchParams.get('year')      ?? undefined,
      month:     searchParams.get('month')     ?? undefined,
      status:    searchParams.get('status')    ?? undefined,
    }

    // 2. Validate query params
    const parsed = listReceiptsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listReceiptsService(parsed.data)

    // 4. Return response — serialize Prisma.Decimal payment.amount to string
    return successResponse(
      {
        receipts: result.receipts.map((receipt) => ({
          id:               receipt.id,
          receiptNumber:    receipt.receiptNumber,
          year:             receipt.year,
          sequence:         receipt.sequence,
          pdfUrl:           receipt.pdfUrl,
          whatsappSent:     receipt.whatsappSent,
          createdAt:        receipt.createdAt,
          remainingBalance: receipt.remainingBalance.toString(),
          payment: {
            id:     receipt.payment.id,
            method: receipt.payment.method,
            amount: receipt.payment.amount.toString(),
            paidAt: receipt.payment.paidAt,
            feeRecord: {
              id:     receipt.payment.feeRecord.id,
              month:  receipt.payment.feeRecord.month,
              year:   receipt.payment.feeRecord.year,
              status: receipt.payment.feeRecord.status,
              studentBatch: {
                id:      receipt.payment.feeRecord.studentBatch.id,
                student: receipt.payment.feeRecord.studentBatch.student,
                batch:   receipt.payment.feeRecord.studentBatch.batch,
              },
            },
          },
        })),
        pagination: result.pagination,
      },
      'Receipts retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}