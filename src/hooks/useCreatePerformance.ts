// src/hooks/useCreatePerformance.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPerformance } from '@/frontend/api/coachPortal';
import { coachPerformanceKeys } from './useCoachPerformance';
import type {
  CreatePerformanceInput,
  CreatePerformanceResult,
} from '@/frontend/types/performance';

/**
 * Records a new performance evaluation. On success, invalidates
 * coachPerformanceKeys.all (the base key, not one specific list key) so
 * every cached page/filter combination for this coach's performance list
 * refetches — matches the pattern of invalidating by prefix rather than
 * tracking every possible params variant individually.
 *
 * No student-side cache to invalidate here: the student portal runs in a
 * separate browser session with its own QueryClient, so there is nothing
 * client-side to invalidate on their behalf even though the new row is
 * technically visible in their own GET /api/student/performance next time
 * they fetch it.
 */
export function useCreatePerformance() {
  const queryClient = useQueryClient();

  return useMutation<CreatePerformanceResult, unknown, CreatePerformanceInput>({
    mutationFn: (input) => createPerformance(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coachPerformanceKeys.all });
    },
  });
}