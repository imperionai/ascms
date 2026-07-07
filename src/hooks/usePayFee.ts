// src/hooks/usePayFee.ts
'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useCreatePaymentOrder } from './useCreatePaymentOrder';
import { useVerifyPayment } from './useVerifyPayment';
import { openRazorpayCheckout } from '@/frontend/utils/openRazorpayCheckout';
import { parseApiError } from '@/frontend/utils/errors';
import type { StudentFeeRecord } from '@/frontend/types/student-fee';

/**
 * Orchestrates the full online-payment flow for a single fee record:
 * create-order -> open Razorpay checkout -> verify -> cache invalidation
 * (handled inside useVerifyPayment's onSuccess).
 *
 * Wraps useCreatePaymentOrder + useVerifyPayment + the reusable
 * openRazorpayCheckout util -- none of which are specific to fees, so a
 * future payment flow can reuse those three pieces directly without
 * going through this hook. This hook only exists to hold the
 * fee-specific orchestration (which fee is currently being paid, what
 * description to show in the checkout widget).
 *
 * Error handling matches RecordOfflinePaymentAction's convention exactly:
 * sonner toast + parseApiError(err).message, since there's no dialog form
 * here to hold an inline Alert.
 */
export function usePayFee() {
  const [payingFeeId, setPayingFeeId] = useState<number | null>(null);
  const createOrder = useCreatePaymentOrder();
  const verify = useVerifyPayment();

  const payFee = useCallback(
    async (fee: StudentFeeRecord) => {
      setPayingFeeId(fee.id);

      let order;
      try {
        order = await createOrder.mutateAsync({ feeRecordId: fee.id });
      } catch (err) {
        toast.error(parseApiError(err).message);
        setPayingFeeId(null);
        return;
      }

      try {
        await openRazorpayCheckout({
          orderId: order.orderId,
          amount: order.amount,
          currency: order.currency,
          name: 'Arjuna Sports Club',
          description: `Fee payment — fee record #${order.feeRecordId}`,
          onSuccess: (response) => {
            verify.mutate(
              {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                feeRecordId: order.feeRecordId,
              },
              {
                onSuccess: () => {
                  toast.success('Payment successful — receipt generated.');
                  setPayingFeeId(null);
                },
                onError: (err) => {
                  toast.error(parseApiError(err).message);
                  setPayingFeeId(null);
                },
              },
            );
          },
          onDismiss: () => setPayingFeeId(null),
        });
      } catch (err) {
        toast.error(parseApiError(err).message);
        setPayingFeeId(null);
      }
    },
    [createOrder, verify],
  );

  return {
    payFee,
    payingFeeId,
  };
}
