// src/hooks/usePaymentReport.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getPaymentReport } from '@/frontend/api/report';
import type { PaymentReportParams, PaymentReportResult } from '@/frontend/types/report';

/**
 * Query key factory for the payment report. Includes params so each
 * distinct type/date-range/year combination caches separately -- same
 * convention as batchReportKey.
 */
export function paymentReportKey(params: PaymentReportParams) {
  return ['reports', 'payments', params] as const;
}

/**
 * staleTime of 60s -- same rationale as the other report hooks: no
 * mutation-hook invalidation wiring (Phase 5.8 decision #7).
 */
export function usePaymentReport(params: PaymentReportParams) {
  return useQuery<PaymentReportResult>({
    queryKey: paymentReportKey(params),
    queryFn: () => getPaymentReport(params),
    staleTime: 60_000,
  });
}