// src/app/api/student/fees/route.ts
// GET /api/student/fees — student views their own fee records (current month + 2 prior)
// Student only. Role enforcement handled by middleware.
// Student identity resolved inside getStudentFeesService via User.id → Student.userId.
// No business logic here — all work is in fee.service.ts.
// Prisma.Decimal fields (amount, totalPaid, remainingBalance) are serialized
// to string in this layer.
//
// Phase 8.1: response now includes studentBatch (sport/batch/coach labeling
// for a student who may have several concurrent fee records, one per
// sport), and totalPaid/remainingBalance — both were computed by the
// service already but silently dropped by this route before this fix.

import { NextRequest } from 'next/server'
import { getStudentFeesService } from '@/lib/fee/fee.service'
import { handleApiError, AppError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

// ── GET /api/student/fees ───────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Extract user ID from header — set by middleware after JWT verification
    const userIdHeader = request.headers.get('x-user-id')
    const userId = userIdHeader ? parseInt(userIdHeader, 10) : null

    if (!userId || isNaN(userId)) {
      throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
    }

    // 2. Call service — resolves Student.id from User.id internally
    //    — throws NOT_FOUND (404) if student profile not found
    const fees = await getStudentFeesService(userId)

    // 3. Return response — serialize Prisma.Decimal fields to string
    return successResponse(
      {
        fees: fees.map((fee) => ({
          id:               fee.id,
          month:            fee.month,
          year:             fee.year,
          amount:           fee.amount.toString(),
          dueDate:          fee.dueDate,
          status:           fee.status,
          createdAt:        fee.createdAt,
          totalPaid:        fee.totalPaid.toString(),
          remainingBalance: fee.remainingBalance.toString(),
          studentBatch: {
            batch: {
              name:  fee.studentBatch.batch.name,
              sport: fee.studentBatch.batch.sport,
              coach: fee.studentBatch.batch.coach,
            },
          },
          payments: fee.payments.map((payment) => ({
            id:     payment.id,
            method: payment.method,
            status: payment.status,
            amount: payment.amount.toString(),
            paidAt: payment.paidAt,
            notes:  payment.notes,
          })),
        })),
      },
      'Fee records retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}