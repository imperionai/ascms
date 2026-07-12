// src/app/api/admin/fees/[id]/route.ts
// GET    /api/admin/fees/[id] — fee record detail with payment history
// DELETE /api/admin/fees/[id] — delete a PENDING fee record
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in fee.service.ts.
// Prisma.Decimal fields (amount) are serialized to string in this layer.

import { NextRequest } from 'next/server'
import { idParamSchema } from '@/lib/validators/common'
import { getFeeService, deleteFeeService } from '@/lib/fee/fee.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/fees/[id] ────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Validate route param
    const { id } = await params
    const parsed = idParamSchema.safeParse({ id })
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid fee record ID'
      return errorResponse(message, 400)
    }

    // 2. Call service — throws NOT_FOUND (404) if record does not exist
    const fee = await getFeeService(parsed.data.id)

    // 3. Return response — serialize Prisma.Decimal amount to string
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
      'Fee record retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}

// ── DELETE /api/admin/fees/[id] ─────────────────────────────────────────────────

export async function DELETE(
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
    //    — throws VALIDATION_ERROR (400) if status is not PENDING
    const result = await deleteFeeService(parsed.data.id, adminUserId)

    // 4. Return success
    return successResponse(
      { feeRecordId: result.feeRecordId },
      'Fee record deleted successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}