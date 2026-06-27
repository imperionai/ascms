// src/app/api/admin/reports/route.ts
// GET /api/admin/reports — dashboard statistics
// Admin only. Role enforcement handled by middleware.
// Returns full dashboard stats: counts, aggregates, charts, top lists.
// No query params — always returns full dashboard snapshot.
// No business logic here — all work is in report.service.ts.

import { NextRequest } from 'next/server'
import { getDashboardStats } from '@/lib/reports/report.service'
import { handleApiError } from '@/lib/errors'
import { successResponse } from '@/lib/response'

// ── GET /api/admin/reports ──────────────────────────────────────────────────────

export async function GET(_request: NextRequest) {
  try {
    const stats = await getDashboardStats()

    return successResponse(
      {
        students: stats.students,
        coaches:  stats.coaches,
        sports:   stats.sports,
        batches:  stats.batches,

        fees: {
          totalPending:            stats.fees.totalPending?.toString()            ?? '0',
          totalOverdue:            stats.fees.totalOverdue?.toString()            ?? '0',
          totalCollectedThisMonth: stats.fees.totalCollectedThisMonth?.toString() ?? '0',
          totalCollectedAllTime:   stats.fees.totalCollectedAllTime?.toString()   ?? '0',
        },

        payments: {
          totalOnline:  stats.payments.totalOnline?.toString()  ?? '0',
          totalOffline: stats.payments.totalOffline?.toString() ?? '0',
          countOnline:  stats.payments.countOnline,
          countOffline: stats.payments.countOffline,
        },

        receipts: stats.receipts,

        revenueLast7Days: stats.revenueLast7Days.map((d) => ({
          date:   d.date,
          amount: d.amount.toString(),
          count:  d.count,
        })),

        revenueLast30Days: stats.revenueLast30Days.map((d) => ({
          date:   d.date,
          amount: d.amount.toString(),
          count:  d.count,
        })),

        topLists: {
          topSportsByStudents:   stats.topLists.topSportsByStudents,
          topCoachesByStudents:  stats.topLists.topCoachesByStudents,
          topBatchesByOccupancy: stats.topLists.topBatchesByOccupancy,
          topStudentsByPendingDues: stats.topLists.topStudentsByPendingDues.map((s) => ({
            id:           s.id,
            fullName:     s.fullName,
            username:     s.username,
            totalDue:     s.totalDue?.toString() ?? '0',
            pendingCount: s.pendingCount,
          })),
        },
      },
      'Dashboard statistics retrieved successfully'
    )

  } catch (error) {
    return handleApiError(error)
  }
}