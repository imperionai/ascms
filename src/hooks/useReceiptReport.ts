// src/hooks/useReceiptReport.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getReceiptReport } from '@/frontend/api/report';
import type { ReceiptReportParams, ReceiptReportResult } from '@/frontend/types/report';

/**
 * Query key factory for the receipt report. Includes params so each
 * distinct type/date-range combination caches separately -- same
 * convention as paymentReportKey.
 */
export function receiptReportKey(params: ReceiptReportParams) {
  return ['reports', 'receipts', params] as const;
}

/**
 * staleTime of 60s -- same rationale as the other report hooks: no
 * mutation-hook invalidation wiring (Phase 5.8 decision #7).
 */
export function useReceiptReport(params: ReceiptReportParams) {
  return useQuery<ReceiptReportResult>({
    queryKey: receiptReportKey(params),
    queryFn: () => getReceiptReport(params),
    staleTime: 60_000,
  });
}