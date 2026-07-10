// src/hooks/useTransferStudentBatch.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transferStudentBatch } from '@/frontend/api/student';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { BatchTransferInput, BatchTransferResult } from '@/frontend/types/student';

interface TransferStudentBatchVariables {
  id: number;
  input: BatchTransferInput;
}

/**
 * Transfers one specific active sport/batch assignment to a new batch.
 *
 * Invalidates ['students'] (list + detail) so the new batch/sport shows
 * immediately, ['batches'] since currentCount changes on both the source
 * and destination batch, AND DASHBOARD_QUERY_KEY, since a transfer changes
 * batch occupancy counts (Batches section, Top Batches by Occupancy) shown
 * on the admin dashboard (Phase 5.2).
 */
export function useTransferStudentBatch() {
  const queryClient = useQueryClient();

  return useMutation<BatchTransferResult, unknown, TransferStudentBatchVariables>({
    mutationFn: ({ id, input }) => transferStudentBatch(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}