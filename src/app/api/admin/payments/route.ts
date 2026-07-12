// src/app/api/admin/payments/route.ts
// GET /api/admin/payments — paginated list of payment records with optional filters
// Admin only. Role enforcement handled by middleware.
// Replaces the 501 stub from Phase 1.1.
// No business logic here — all work is in payment.service.ts.
//
// Phase 8.1 Batch 8b: added search, sportId, batchId query params.

import { NextRequest } from 'next/server'
import { listPaymentsSchema } from '@/lib/validators/payment'
import { listPaymentsService } from '@/lib/payment/payment.service'
import { handleApiError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/payments ─────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract query params — all arrive as strings; schema handles coercion
    const { searchParams } = request.nextUrl
    const query = {
      page:        searchParams.get('page')        ?? undefined,
      limit:       searchParams.get('limit')       ?? undefined,
      feeRecordId: searchParams.get('feeRecordId') ?? undefined,
      studentId:   searchParams.get('studentId')   ?? undefined,
      sportId:     searchParams.get('sportId')     ?? undefined,
      batchId:     searchParams.get('batchId')     ?? undefined,
      search:      searchParams.get('search')      ?? undefined,
      method:      searchParams.get('method')      ?? undefined,
      status:      searchParams.get('status')      ?? undefined,
    }

    // 2. Validate query params
    const parsed = listPaymentsSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listPaymentsService(parsed.data)

    // 4. Return response — serialize Prisma.Decimal amount fields to string
    return successResponse(
      {
        payments: result.payments.map((payment) => ({
          id:                payment.id,
          feeRecordId:       payment.feeRecordId,
          method:            payment.method,
          status:            payment.status,
          amount:            payment.amount.toString(),
          razorpayOrderId:   payment.razorpayOrderId,
          razorpayPaymentId: payment.razorpayPaymentId,
          paidAt:            payment.paidAt,
          notes:             payment.notes,
          createdAt:         payment.createdAt,
          updatedAt:         payment.updatedAt,
          feeRecord: {
            id:               payment.feeRecord.id,
            month:            payment.feeRecord.month,
            year:             payment.feeRecord.year,
            amount:           payment.feeRecord.amount.toString(),
            status:           payment.feeRecord.status,
            totalPaid:        payment.feeRecord.totalPaid.toString(),
            remainingBalance: payment.feeRecord.remainingBalance.toString(),
            studentBatch: {
              id:      payment.feeRecord.studentBatch.id,
              student: payment.feeRecord.studentBatch.student,
              batch:   payment.feeRecord.studentBatch.batch,
            },
          },
        })),
        pagination: result.pagination,
      },
      'Payments retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}