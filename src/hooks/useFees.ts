// src/hooks/useFees.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listFees } from '@/frontend/api/fee';
import type { FeesListResult, ListFeesParams } from '@/frontend/types/fee';

/**
 * Query key factory for the fees list. Includes params so each distinct
 * page/filter combination caches separately — same convention as
 * coachesListKey/studentsListKey.
 */
export function feesListKey(params: ListFeesParams) {
  return ['fees', 'list', params] as const;
}

export function useFees(params: ListFeesParams) {
  return useQuery<FeesListResult>({
    queryKey: feesListKey(params),
    queryFn: () => listFees(params),
  });
}