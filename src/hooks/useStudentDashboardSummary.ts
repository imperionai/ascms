// src/hooks/useStudentDashboardSummary.ts
'use client';

import { useMemo } from 'react';
import { useMyFees } from './useMyFees';
import { useMyReceipts } from './useMyReceipts';
import type { StudentFeeRecord } from '@/frontend/types/student-fee';
import type { StudentReceiptSummary } from '@/frontend/types/student-receipt';

export interface StudentDashboardSummary {
  outstandingBalance: number;
  overdueCount: number;
  pendingCount: number;
  nextDueDate: string | null;
  recentReceipts: StudentReceiptSummary[];
}

// Phase 8.1: PARTIAL is now a real, payable status -- a partially-paid fee
// still owes money and must count toward outstanding balance and next due
// date, same as PENDING/OVERDUE. outstandingBalance now sums
// remainingBalance, not amount -- summing the full amount would overstate
// what's actually owed on a PARTIAL fee.
function computeSummary(
  fees: StudentFeeRecord[],
  receipts: StudentReceiptSummary[],
): StudentDashboardSummary {
  const payable = fees.filter(
    (fee) => fee.status === 'PENDING' || fee.status === 'OVERDUE' || fee.status === 'PARTIAL',
  );

  const outstandingBalance = payable.reduce((sum, fee) => sum + Number(fee.remainingBalance), 0);
  const overdueCount = fees.filter((fee) => fee.status === 'OVERDUE').length;
  const pendingCount = fees.filter((fee) => fee.status === 'PENDING').length;

  const nextDue = [...payable].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
  )[0];

  // receipts arrive newest-first already (service orders by createdAt desc)
  const recentReceipts = receipts.slice(0, 3);

  return {
    outstandingBalance,
    overdueCount,
    pendingCount,
    nextDueDate: nextDue ? nextDue.dueDate : null,
    recentReceipts,
  };
}

/**
 * NOT a network hook -- there is no /api/student/dashboard endpoint and
 * none will be added (locked architecture decision, Phase 6.2). Composes
 * useMyFees() + useMyReceipts() and computes summary stats client-side.
 *
 * Reuses both hooks' caches directly -- no separate fetch, no separate
 * query key. Invalidating ['student', 'fees'] or ['student', 'receipts']
 * refreshes this automatically -- there is no dedicated dashboard key to
 * invalidate separately, unlike the admin DASHBOARD_QUERY_KEY.
 */
export function useStudentDashboardSummary() {
  const feesQuery = useMyFees();
  const receiptsQuery = useMyReceipts();

  const summary = useMemo(() => {
    if (!feesQuery.data || !receiptsQuery.data) {
      return null;
    }
    return computeSummary(feesQuery.data.fees, receiptsQuery.data.receipts);
  }, [feesQuery.data, receiptsQuery.data]);

  return {
    summary,
    isLoading: feesQuery.isLoading || receiptsQuery.isLoading,
    isError: feesQuery.isError || receiptsQuery.isError,
    error: feesQuery.error ?? receiptsQuery.error,
    refetchFees: feesQuery.refetch,
    refetchReceipts: receiptsQuery.refetch,
  };
}