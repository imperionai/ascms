// src/hooks/useCoachPerformance.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getCoachPerformance } from '@/frontend/api/coachPortal';
import type {
  ListPerformanceResult,
  CoachPerformanceParams,
} from '@/frontend/types/performance';

/**
 * Query key factory for the coach's own performance records.
 * `all` is the base key — used by useCreatePerformance to invalidate
 * every cached page/filter combination after a new evaluation is
 * recorded (invalidateQueries matches by key prefix, so invalidating
 * `all` catches every `list(params)` variant regardless of params).
 * `list(params)` includes params so each distinct page/limit/studentId
 * combination caches separately — same convention as feesListKey.
 */
export const coachPerformanceKeys = {
  all: ['coach', 'performance'] as const,
  list: (params: CoachPerformanceParams) =>
    [...coachPerformanceKeys.all, params] as const,
};

export function useCoachPerformance(params: CoachPerformanceParams = {}) {
  return useQuery<ListPerformanceResult>({
    queryKey: coachPerformanceKeys.list(params),
    queryFn: () => getCoachPerformance(params),
  });
}