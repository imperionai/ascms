// src/hooks/useGenerateFees.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { generateFees } from '@/frontend/api/fee';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { GenerateFeesInput, GenerateFeesResult } from '@/frontend/types/fee';

/**
 * Triggers monthly fee generation for all eligible students. On success,
 * invalidates every ['fees'] query so newly-generated records appear in
 * the list immediately, AND DASHBOARD_QUERY_KEY, since fee generation
 * changes DashboardFeeStats.totalPending (dashboard.ts) — same rationale
 * as useTransferStudentBatch's dashboard invalidation.
 */
export function useGenerateFees() {
  const queryClient = useQueryClient();

  return useMutation<GenerateFeesResult, unknown, GenerateFeesInput>({
    mutationFn: (input) => generateFees(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['fees'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}