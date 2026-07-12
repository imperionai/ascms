// src/app/api/student/receipts/route.ts
// GET /api/student/receipts — student views their own receipts (3-month window)
// Student only. Role enforcement handled by middleware.
// Student identity resolved inside getStudentReceiptsService via User.id → Student.userId.
// No business logic here — all work is in receipt.service.ts.
// Prisma.Decimal fields serialized to string in this layer.

import { NextRequest } from 'next/server'
import { getStudentReceiptsService } from '@/lib/receipt/receipt.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

// ── GET /api/student/receipts ───────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract user ID — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Call service — resolves Student.id from User.id internally
    //    — throws NOT_FOUND (404) if student profile not found
    const receipts = await getStudentReceiptsService(userId)

    // 3. Return response — serialize Prisma.Decimal payment.amount to string
    return successResponse(
      {
        receipts: receipts.map((receipt) => ({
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
      },
      'Receipts retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}