// src/hooks/useAssignStudentBatch.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assignStudentBatch } from '@/frontend/api/student';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { AssignBatchInput, AssignBatchResult } from '@/frontend/types/student';

interface AssignStudentBatchVariables {
  id: number;
  input: AssignBatchInput;
}

/**
 * Assigns a student to an additional sport/batch. Invalidates ['students']
 * (list + detail), ['batches'] (currentCount changes on the target batch),
 * and DASHBOARD_QUERY_KEY (batch occupancy stats) — same rationale as
 * useTransferStudentBatch.
 */
export function useAssignStudentBatch() {
  const queryClient = useQueryClient();

  return useMutation<AssignBatchResult, unknown, AssignStudentBatchVariables>({
    mutationFn: ({ id, input }) => assignStudentBatch(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: ['batches'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}