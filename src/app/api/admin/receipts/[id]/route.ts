// src/app/api/admin/receipts/[id]/route.ts
// GET /api/admin/receipts/[id] — full receipt detail for admin
// Admin only. Role enforcement handled by middleware.
// No ownership check — admin can view any receipt.
// No business logic here — all work is in receipt.service.ts.
// Prisma.Decimal fields serialized to string in this layer.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { getReceiptService } from '@/lib/receipt/receipt.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/receipts/[id] ────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid receipt ID'
      return errorResponse(message, 400)
    }

    // 2. Call service — no studentId passed (admin view, no ownership check)
    //    — throws NOT_FOUND (404) if receipt does not exist
    const receipt = await getReceiptService(parsed.data.id)

    // 3. Return response — serialize both Prisma.Decimal amount fields to string
    return successResponse(
      {
        id:             receipt.id,
        receiptNumber:  receipt.receiptNumber,
        year:           receipt.year,
        sequence:       receipt.sequence,
        pdfUrl:         receipt.pdfUrl,
        whatsappSent:   receipt.whatsappSent,
        whatsappSentAt: receipt.whatsappSentAt,
        createdAt:      receipt.createdAt,
        updatedAt:      receipt.updatedAt,
        payment: {
          id:                receipt.payment.id,
          method:            receipt.payment.method,
          status:            receipt.payment.status,
          amount:            receipt.payment.amount.toString(),
          razorpayOrderId:   receipt.payment.razorpayOrderId,
          razorpayPaymentId: receipt.payment.razorpayPaymentId,
          paidAt:            receipt.payment.paidAt,
          notes:             receipt.payment.notes,
          feeRecord: {
            id:     receipt.payment.feeRecord.id,
            month:  receipt.payment.feeRecord.month,
            year:   receipt.payment.feeRecord.year,
            amount: receipt.payment.feeRecord.amount.toString(),
            student: {
              id:           receipt.payment.feeRecord.student.id,
              fullName:     receipt.payment.feeRecord.student.fullName,
              phone:        receipt.payment.feeRecord.student.phone,
              guardianName: receipt.payment.feeRecord.student.guardianName,
              user:         receipt.payment.feeRecord.student.user,
            },
          },
        },
      },
      'Receipt retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}