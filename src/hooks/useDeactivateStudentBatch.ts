// src/hooks/useDeactivateStudentBatch.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deactivateStudentBatch } from '@/frontend/api/student';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { DeactivateSportInput, DeactivateSportResult } from '@/frontend/types/student';

interface DeactivateStudentBatchVariables {
  id: number;
  batchId: number;
  input: DeactivateSportInput;
}

/**
 * Ends a student's assignment to one specific sport/batch. Invalidates
 * ['students'], ['batches'], and DASHBOARD_QUERY_KEY — same rationale as
 * useTransferStudentBatch/useAssignStudentBatch.
 */
export function useDeactivateStudentBatch() {
  const queryClient = useQueryClient();

  return useMutation<DeactivateSportResult, unknown, DeactivateStudentBatchVariables>({
    mutationFn: ({ id, batchId, input }) => deactivateStudentBatch(id, batchId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}