// src/app/api/admin/payments/offline/route.ts
// POST /api/admin/payments/offline — record a manual offline payment for a fee record
// Admin only. Role enforcement handled by middleware.
// Creates a Payment(COMPLETED) row and sets FeeRecord.status = PAID.
// No business logic here — all work is in payment.service.ts.

import { NextRequest } from 'next/server'
import { offlinePaymentSchema } from '@/lib/validators/payment'
import { offlinePaymentService } from '@/lib/payment/payment.service'
import { handleApiError, AppError } from '@/lib/errors'
import { createdResponse } from '@/lib/response'
export const runtime = 'nodejs'

// ── POST /api/admin/payments/offline ───────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // 1. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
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
    const parsed = offlinePaymentSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if fee record does not exist
    //    — throws DUPLICATE_PAYMENT (409) if fee already paid
    //    — throws VALIDATION_ERROR (400) if fee is waived
    //    — throws VALIDATION_ERROR (400) if amount does not match fee amount
    const payment = await offlinePaymentService(parsed.data, adminUserId)

    // 5. Return 201 Created — new Payment row created
    //    Serialize both Prisma.Decimal amount fields to string
    return createdResponse(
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
      'Offline payment recorded successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}