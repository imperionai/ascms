// src/app/api/admin/fees/[id]/waive/route.ts
// PATCH /api/admin/fees/[id]/waive — waive a PENDING or OVERDUE fee record
// Admin only. Role enforcement handled by middleware.
// No request body required — id from route param is the only input.
// No business logic here — all work is in fee.service.ts.
// Prisma.Decimal fields (amount) are serialized to string in this layer.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { waiveFeeService } from '@/lib/fee/fee.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── PATCH /api/admin/fees/[id]/waive ───────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Extract admin user ID — set by middleware after JWT verification
    const adminUserIdHeader = request.headers.get('x-user-id')
    const adminUserId = adminUserIdHeader ? parseInt(adminUserIdHeader, 10) : null

    if (!adminUserId || isNaN(adminUserId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid fee record ID'
      return errorResponse(message, 400)
    }

    // 3. Call service
    //    — throws NOT_FOUND (404) if record does not exist
    //    — throws DUPLICATE_PAYMENT (409) if status is PAID
    //    — throws ALREADY_EXISTS (409) if status is already WAIVED
    const fee = await waiveFeeService(parsed.data.id, adminUserId)

    // 4. Return updated record — serialize Prisma.Decimal amount to string
    return successResponse(
      {
        id:               fee.id,
        month:            fee.month,
        year:             fee.year,
        amount:           fee.amount.toString(),
        dueDate:          fee.dueDate,
        status:           fee.status,
        createdAt:        fee.createdAt,
        updatedAt:        fee.updatedAt,
        totalPaid:        fee.totalPaid.toString(),
        remainingBalance: fee.remainingBalance.toString(),
        studentBatch: {
          id: fee.studentBatch.id,
          student: fee.studentBatch.student,
          batch: fee.studentBatch.batch,
        },
        payments: fee.payments.map((payment) => ({
          id:     payment.id,
          method: payment.method,
          status: payment.status,
          amount: payment.amount.toString(),
          paidAt: payment.paidAt,
          notes:  payment.notes,
        })),
      },
      'Fee record waived successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}