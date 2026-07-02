// src/hooks/useUpdateCoachStatus.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateCoachStatus } from '@/frontend/api/coach';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type {
  CoachStatusUpdateInput,
  CoachStatusUpdateResult,
} from '@/frontend/types/coach';

interface UpdateCoachStatusVariables {
  id: number;
  input: CoachStatusUpdateInput;
}

/**
 * Activates or reactivates a coach (ACTIVE | INACTIVE only). Invalidates
 * ['coaches'] AND DASHBOARD_QUERY_KEY, since a status flip changes the
 * Coaches active/inactive counts on the admin dashboard (Phase 5.2) -- same
 * rationale as useUpdateStudentStatus.
 */
export function useUpdateCoachStatus() {
  const queryClient = useQueryClient();

  return useMutation<CoachStatusUpdateResult, unknown, UpdateCoachStatusVariables>({
    mutationFn: ({ id, input }) => updateCoachStatus(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coaches'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}
