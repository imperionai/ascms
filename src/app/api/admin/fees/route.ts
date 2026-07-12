// src/app/api/admin/fees/route.ts
// GET /api/admin/fees — paginated fee record list with optional filters
// Admin only. Role enforcement handled by middleware.
// No business logic here — all work is in fee.service.ts.
// Prisma.Decimal fields (amount) are serialized to string in this layer.
//
// Phase 8.1 Batch 8b: added search, sportId, batchId query params.

import { NextRequest } from 'next/server'
import { listFeesSchema } from '@/lib/validators/fee'
import { listFeesService } from '@/lib/fee/fee.service'
import { handleApiError } from '@/lib/errors'
import { successResponse, errorResponse } from '@/lib/response'

// ── GET /api/admin/fees ─────────────────────────────────────────────────────────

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
      month:     searchParams.get('month')     ?? undefined,
      year:      searchParams.get('year')      ?? undefined,
      status:    searchParams.get('status')    ?? undefined,
    }

    // 2. Validate query params
    const parsed = listFeesSchema.safeParse(query)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Invalid query parameters'
      return errorResponse(message, 400)
    }

    // 3. Call service
    const result = await listFeesService(parsed.data)

    // 4. Return response — serialize Prisma.Decimal amount to string
    return successResponse(
      {
        fees: result.fees.map((fee) => ({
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
            id: fee.studentBatch.id,
            student: fee.studentBatch.student,
            batch: fee.studentBatch.batch,
          },
        })),
        pagination: result.pagination,
      },
      'Fee records retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}