// src/hooks/useVerifyPayment.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { verifyPayment } from '@/frontend/api/studentPortal';
import { myFeesKey } from './useMyFees';
import { myReceiptsKey } from './useMyReceipts';
import type { VerifyPaymentInput, VerifyPaymentResult } from '@/frontend/types/student-payment';

/**
 * Verifies the Razorpay signature and completes the payment. On success,
 * invalidates ['student', 'fees'] and ['student', 'receipts'] -- verified
 * against verifyPaymentService (payment.service.ts): it updates
 * Payment=COMPLETED + FeeRecord=PAID in a transaction, then calls
 * createReceiptService() to generate a Receipt. Both resources are
 * affected by a single call, same reasoning as useRecordOfflinePayment on
 * the admin side. No DASHBOARD_QUERY_KEY-equivalent to invalidate
 * separately -- useStudentDashboardSummary is derived from these same two
 * keys and refreshes automatically once they're invalidated.
 */
export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation<VerifyPaymentResult, unknown, VerifyPaymentInput>({
    mutationFn: (input) => verifyPayment(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myFeesKey });
      void queryClient.invalidateQueries({ queryKey: myReceiptsKey });
    },
  });
}
