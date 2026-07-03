// src/hooks/usePayments.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listPayments } from '@/frontend/api/payment';
import type { PaymentsListResult, ListPaymentsParams } from '@/frontend/types/payment';

/**
 * Query key factory for the payments list. Includes params so each
 * distinct page/filter combination caches separately — same convention
 * as feesListKey.
 */
export function paymentsListKey(params: ListPaymentsParams) {
  return ['payments', 'list', params] as const;
}

export function usePayments(params: ListPaymentsParams) {
  return useQuery<PaymentsListResult>({
    queryKey: paymentsListKey(params),
    queryFn: () => listPayments(params),
  });
}