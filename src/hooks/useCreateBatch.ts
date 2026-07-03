// src/hooks/useCreateBatch.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createBatch } from '@/frontend/api/batch';
import type { CreateBatchInput, CreateBatchResult } from '@/frontend/types/batch';

/**
 * Creates a new batch. On success, invalidates every ['batches'] query --
 * list, detail, and the Transfer dropdown's options cache all share this
 * prefix -- so the new batch appears everywhere immediately. No detail-page
 * invalidation needed -- a batch that didn't exist has no stale detail
 * cache to clear.
 */
export function useCreateBatch() {
  const queryClient = useQueryClient();

  return useMutation<CreateBatchResult, unknown, CreateBatchInput>({
    mutationFn: (input) => createBatch(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
    },
  });
}