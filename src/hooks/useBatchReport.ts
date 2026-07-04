// src/hooks/useBatchReport.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getBatchReport } from '@/frontend/api/report';
import type { BatchReportParams, BatchReportResult } from '@/frontend/types/report';

/**
 * Query key factory for the batch report. Includes params so each
 * distinct type/sportId/coachId combination caches separately -- same
 * convention as studentReportKey.
 */
export function batchReportKey(params: BatchReportParams) {
  return ['reports', 'batches', params] as const;
}

/**
 * staleTime of 60s -- same rationale as the other report hooks: no
 * mutation-hook invalidation wiring (Phase 5.8 decision #7).
 */
export function useBatchReport(params: BatchReportParams) {
  return useQuery<BatchReportResult>({
    queryKey: batchReportKey(params),
    queryFn: () => getBatchReport(params),
    staleTime: 60_000,
  });
}