// src/hooks/useUpdateBatch.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateBatch } from '@/frontend/api/batch';
import type { UpdateBatchInput, BatchUpdateResult } from '@/frontend/types/batch';

interface UpdateBatchVariables {
  id: number;
  input: UpdateBatchInput;
}

/**
 * Updates a batch's editable fields (name, coachId, schedule, maxCapacity,
 * monthlyFee). On success, invalidates every ['batches'] query -- list,
 * this batch's detail, and the Transfer dropdown options all share that key
 * prefix, same convention as useUpdateCoach.
 */
export function useUpdateBatch() {
  const queryClient = useQueryClient();

  return useMutation<BatchUpdateResult, unknown, UpdateBatchVariables>({
    mutationFn: ({ id, input }) => updateBatch(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
    },
  });
}