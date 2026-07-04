// src/hooks/useFinancialReport.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getFinancialReport } from '@/frontend/api/report';
import type { FinancialReportParams, FinancialReportResult } from '@/frontend/types/report';

/**
 * Query key factory for the financial report. Includes params so each
 * distinct period/year/month/date-range combination caches separately --
 * same convention as batchesListKey.
 */
export function financialReportKey(params: FinancialReportParams) {
  return ['reports', 'financial', params] as const;
}

/**
 * staleTime of 60s -- financial figures are aggregate/expensive queries
 * that don't need to reflect every single payment the instant it lands
 * (per Phase 5.8 decision: no mutation-hook invalidation wiring; rely on
 * staleTime/refetch policy instead).
 */
export function useFinancialReport(params: FinancialReportParams) {
  return useQuery<FinancialReportResult>({
    queryKey: financialReportKey(params),
    queryFn: () => getFinancialReport(params),
    staleTime: 60_000,
  });
}