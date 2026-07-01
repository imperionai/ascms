// src/hooks/useUpdateStudentStatus.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateStudentStatus } from '@/frontend/api/student';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type {
  StudentStatusUpdateInput,
  StudentStatusUpdateResult,
} from '@/frontend/types/student';

interface UpdateStudentStatusVariables {
  id: number;
  input: StudentStatusUpdateInput;
}

/**
 * Activates or reactivates a student (ACTIVE | INACTIVE only — SUSPENDED is
 * not settable here, see StudentStatusUpdateInput).
 *
 * Invalidates ['students'] (list + detail) AND DASHBOARD_QUERY_KEY, since a
 * status flip changes the Students Active/Inactive counts shown on the
 * admin dashboard (Phase 5.2) — without this the dashboard would show stale
 * counts until its own 30s staleTime lapses.
 */
export function useUpdateStudentStatus() {
  const queryClient = useQueryClient();

  return useMutation<StudentStatusUpdateResult, unknown, UpdateStudentStatusVariables>({
    mutationFn: ({ id, input }) => updateStudentStatus(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}
