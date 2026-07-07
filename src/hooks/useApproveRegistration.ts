// src/hooks/useApproveRegistration.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { approveRegistration } from '@/frontend/api/registration';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type { ApproveRegistrationResult } from '@/frontend/types/registration';

/**
 * Approves a pending registration request — creates a User + Student,
 * assigns the batch, and increments the batch's currentCount.
 *
 * Invalidates ['registrations'] (the approved request leaves the pending
 * list), ['students'] (a new student now exists), AND DASHBOARD_QUERY_KEY,
 * since this changes batch occupancy and student counts shown on the
 * admin dashboard — same rationale as useTransferStudentBatch and
 * useUpdateStudentStatus.
 */
export function useApproveRegistration() {
  const queryClient = useQueryClient();

  return useMutation<ApproveRegistrationResult, unknown, number>({
    mutationFn: (id: number) => approveRegistration(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['registrations'] });
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}