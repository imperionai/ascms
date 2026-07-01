// src/hooks/useBatchOptions.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listBatchOptions } from '@/frontend/api/batch';
import type { BatchOptionsResult } from '@/frontend/types/batch';

export const BATCH_OPTIONS_QUERY_KEY = ['batches', 'options'] as const;

/**
 * Fetches a broad page of batches for the Transfer Batch dropdown only —
 * not the eventual Batch Management list query (Phase 5.4). Kept under a
 * distinct key so it won't collide with or be invalidated by that phase's
 * hooks later.
 *
 * enabled defaults to true, but TransferBatchAction passes the dialog's
 * open state so this never fetches until the dialog is actually opened.
 */
export function useBatchOptions(enabled = true) {
  return useQuery<BatchOptionsResult>({
    queryKey: BATCH_OPTIONS_QUERY_KEY,
    queryFn: listBatchOptions,
    staleTime: 60_000, // batches change far less often than student data
    enabled,
  });
}