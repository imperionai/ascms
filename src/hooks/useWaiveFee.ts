// src/hooks/useWaiveFee.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { waiveFee } from '@/frontend/api/fee';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { WaiveFeeResult } from '@/frontend/types/fee';

/**
 * Waives a PENDING or OVERDUE fee record (see waiveFeeService's guards —
 * PAID and already-WAIVED records are rejected server-side with 409).
 * Variables are just the fee record id — waiveFeeSchema's body is `{}`,
 * so there's no separate input object to pass, unlike
 * useUpdateCoachStatus's { id, input } shape.
 *
 * Invalidates ['fees'] (list) AND DASHBOARD_QUERY_KEY, since waiving
 * changes DashboardFeeStats.totalPending/totalOverdue — same rationale
 * as useGenerateFees.
 */
export function useWaiveFee() {
  const queryClient = useQueryClient();

  return useMutation<WaiveFeeResult, unknown, number>({
    mutationFn: (id) => waiveFee(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['fees'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}