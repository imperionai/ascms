// src/app/api/student/payments/verify/route.ts
// POST /api/student/payments/verify — verify Razorpay signature and complete payment
// Student only. Role enforcement handled by middleware.
// Updates existing Payment(PENDING) row — does NOT create a new row.
// Sets FeeRecord.status = PAID on success via interactive transaction.
// No business logic here — all work is in payment.service.ts.

import { NextRequest } from 'next/server'
import { verifyPaymentSchema } from '@/lib/validators/payment'
import { verifyPaymentService } from '@/lib/payment/payment.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'
export const runtime = 'nodejs'
// ── POST /api/student/payments/verify ──────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // 1. Extract user ID — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Parse body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      throw new AppError('Invalid JSON body', 400, 'VALIDATION_ERROR')
    }

    // 3. Validate body
    const parsed = verifyPaymentSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if no PENDING Payment row found
    //    — throws PAYMENT_FAILED (400) if signature verification fails
    //    — throws DUPLICATE_PAYMENT (409) if fee already paid
    const payment = await verifyPaymentService(parsed.data, userId)

    // 5. Return 200 — updates existing resource, not a new creation
    //    Serialize both Prisma.Decimal amount fields to string
    return successResponse(
      {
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
      },
      'Payment verified successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}