// src/hooks/useRecordOfflinePayment.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recordOfflinePayment } from '@/frontend/api/payment';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { OfflinePaymentInput, OfflinePaymentResult } from '@/frontend/types/payment';

/**
 * Records a manual/cash payment for a fee record. Error-agnostic, same
 * as useGenerateFees/useWaiveFee — no onError handler here; the
 * consuming Action component calls parseApiError() and surfaces the
 * message itself.
 *
 * Invalidates ['payments'], ['fees'], ['receipts'], and
 * DASHBOARD_QUERY_KEY — verified against offlinePaymentService
 * (payment.service.ts): it creates a Payment(COMPLETED) row, updates
 * FeeRecord.status to PAID in the same transaction, and afterwards calls
 * createReceiptService() to generate a Receipt. All three resources plus
 * the dashboard's aggregate stats are affected by a single call, unlike
 * useGenerateFees/useWaiveFee which only touch fees + the dashboard.
 */
export function useRecordOfflinePayment() {
  const queryClient = useQueryClient();

  return useMutation<OfflinePaymentResult, unknown, OfflinePaymentInput>({
    mutationFn: (input) => recordOfflinePayment(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['fees'] });
      void queryClient.invalidateQueries({ queryKey: ['receipts'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}