// src/app/api/student/payments/create-order/route.ts
// POST /api/student/payments/create-order — create a Razorpay order for a fee record
// Student only. Role enforcement handled by middleware.
// Creates a Payment(PENDING) row and returns orderId to the frontend.
// No business logic here — all work is in payment.service.ts.

import { NextRequest } from 'next/server'
import { createOrderSchema } from '@/lib/validators/payment'
import { createOrderService } from '@/lib/payment/payment.service'
import { handleApiError, AppError } from '@/lib/errors'
import { createdResponse } from '@/lib/response'

// ── POST /api/student/payments/create-order ─────────────────────────────────────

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
    const parsed = createOrderSchema.safeParse(body)
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? 'Validation failed',
        400,
        'VALIDATION_ERROR'
      )
    }

    // 4. Call service
    //    — throws NOT_FOUND (404) if fee record does not exist
    //    — throws FORBIDDEN (403) if fee record belongs to another student
    //    — throws DUPLICATE_PAYMENT (409) if fee already paid
    //    — throws VALIDATION_ERROR (400) if fee is waived
    const result = await createOrderService(parsed.data, userId)

    // 5. Return 201 Created — serialize Prisma.Decimal amount to string
    return createdResponse(
      {
        orderId:     result.orderId,
        amount:      result.amount.toString(),
        currency:    result.currency,
        feeRecordId: result.feeRecordId,
        paymentId:   result.paymentId,
      },
      'Payment order created successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}