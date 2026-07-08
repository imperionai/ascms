// src/hooks/useMyPerformance.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getMyPerformance } from '@/frontend/api/studentPortal';
import type {
  ListPerformanceResult,
  StudentPerformanceParams,
} from '@/frontend/types/performance';

/**
 * Query key factory for the authenticated student's own performance
 * records. `all` is the base key (kept for symmetry with
 * coachPerformanceKeys, and available for future invalidation if a
 * student-side mutation is ever added to this domain). `list(params)`
 * includes params (page/limit only — no studentId exists on this route)
 * so each distinct page caches separately.
 */
export const studentPerformanceKeys = {
  all: ['student', 'performance'] as const,
  list: (params: StudentPerformanceParams) =>
    [...studentPerformanceKeys.all, params] as const,
};

export function useMyPerformance(params: StudentPerformanceParams = {}) {
  return useQuery<ListPerformanceResult>({
    queryKey: studentPerformanceKeys.list(params),
    queryFn: () => getMyPerformance(params),
  });
}