// src/hooks/useBatches.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listBatches } from '@/frontend/api/batch';
import type { BatchesListResult, ListBatchesParams } from '@/frontend/types/batch';

/**
 * Query key factory for the batches list. Includes params so each distinct
 * page/filter/search combination caches separately -- same convention as
 * coachesListKey.
 */
export function batchesListKey(params: ListBatchesParams) {
  return ['batches', 'list', params] as const;
}

export function useBatches(params: ListBatchesParams) {
  return useQuery<BatchesListResult>({
    queryKey: batchesListKey(params),
    queryFn: () => listBatches(params),
  });
}