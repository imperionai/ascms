// src/hooks/useBatch.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getBatch } from '@/frontend/api/batch';
import type { BatchDetail } from '@/frontend/types/batch';

/**
 * Query key factory for a single batch's detail. Shares the ['batches']
 * prefix with batchesListKey so both list and detail caches are cleared
 * together by invalidateQueries({ queryKey: ['batches'] }).
 */
export function batchKey(id: number) {
  return ['batches', 'detail', id] as const;
}

/**
 * enabled: Number.isFinite(id) guards against firing with an invalid/NaN id
 * while the [id] route param is still resolving -- same guard as useCoach.
 */
export function useBatch(id: number) {
  return useQuery<BatchDetail>({
    queryKey: batchKey(id),
    queryFn: () => getBatch(id),
    enabled: Number.isFinite(id),
  });
}