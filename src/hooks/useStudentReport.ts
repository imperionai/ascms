// src/hooks/useStudentReport.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getStudentReport } from '@/frontend/api/report';
import type { StudentReportParams, StudentReportResult } from '@/frontend/types/report';

/**
 * Query key factory for the student report. Includes params so each
 * distinct type/date-range combination caches separately -- same
 * convention as financialReportKey.
 */
export function studentReportKey(params: StudentReportParams) {
  return ['reports', 'students', params] as const;
}

/**
 * staleTime of 60s -- same rationale as useFinancialReport: no mutation-hook
 * invalidation wiring for reports (Phase 5.8 decision #7), rely on
 * staleTime/refetch policy instead.
 */
export function useStudentReport(params: StudentReportParams) {
  return useQuery<StudentReportResult>({
    queryKey: studentReportKey(params),
    queryFn: () => getStudentReport(params),
    staleTime: 60_000,
  });
}