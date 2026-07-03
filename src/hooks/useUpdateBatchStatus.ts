// src/hooks/useUpdateBatchStatus.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateBatchStatus } from '@/frontend/api/batch';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type {
  BatchStatusUpdateInput,
  BatchStatusUpdateResult,
} from '@/frontend/types/batch';

interface UpdateBatchStatusVariables {
  id: number;
  input: BatchStatusUpdateInput;
}

/**
 * Activates or deactivates a batch. Invalidates ['batches'] (list, detail,
 * and the Transfer dropdown options all share that prefix) AND
 * DASHBOARD_QUERY_KEY, since a status flip changes batch counts/occupancy
 * shown on the admin dashboard (Phase 5.2) -- same rationale as
 * useUpdateCoachStatus and useTransferStudentBatch.
 */
export function useUpdateBatchStatus() {
  const queryClient = useQueryClient();

  return useMutation<BatchStatusUpdateResult, unknown, UpdateBatchStatusVariables>({
    mutationFn: ({ id, input }) => updateBatchStatus(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}