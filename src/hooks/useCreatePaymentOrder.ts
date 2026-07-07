// src/hooks/useCreatePaymentOrder.ts
'use client';

import { useMutation } from '@tanstack/react-query';
import { createPaymentOrder } from '@/frontend/api/studentPortal';
import type { CreateOrderInput, CreateOrderResult } from '@/frontend/types/student-payment';

/**
 * Creates a Razorpay order for a fee record. No cache invalidation here --
 * creating an order doesn't change any data the UI displays; only a
 * successful verify (useVerifyPayment) does.
 */
export function useCreatePaymentOrder() {
  return useMutation<CreateOrderResult, unknown, CreateOrderInput>({
    mutationFn: (input) => createPaymentOrder(input),
  });
}
