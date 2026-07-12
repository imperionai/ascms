// src/hooks/useMyPaymentHistory.ts
'use client';

import { useMemo } from 'react';
import { useMyFees } from './useMyFees';
import type { StudentPaymentHistoryItem } from '@/frontend/types/student-payment';

/**
 * NOT a network hook -- there is no GET /api/student/payments endpoint
 * and none will be added (locked architecture decision, Phase 6.2).
 * Wraps useMyFees() and flattens fee.payments[] into a single list,
 * carrying the parent fee's id/month/year/sport/batch onto each payment
 * so the history table can display which fee period AND which sport each
 * payment belongs to -- necessary now that a student can have several
 * concurrent fee records for the same month, one per sport.
 *
 * Reuses useMyFees()'s cache directly -- no separate fetch, no separate
 * query key. Invalidating ['student', 'fees'] refreshes this automatically.
 */
export function useMyPaymentHistory() {
  const feesQuery = useMyFees();

  const payments = useMemo<StudentPaymentHistoryItem[]>(() => {
    if (!feesQuery.data) {
      return [];
    }

    return feesQuery.data.fees.flatMap((fee) =>
      fee.payments.map((payment) => ({
        ...payment,
        feeRecordId: fee.id,
        feeMonth: fee.month,
        feeYear: fee.year,
        feeSport: fee.studentBatch.batch.sport.name,
        feeBatch: fee.studentBatch.batch.name,
      })),
    );
  }, [feesQuery.data]);

  return {
    payments,
    isLoading: feesQuery.isLoading,
    isError: feesQuery.isError,
    error: feesQuery.error,
    refetch: feesQuery.refetch,
  };
}