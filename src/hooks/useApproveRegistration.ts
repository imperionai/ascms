// src/hooks/useApproveRegistration.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { approveRegistration } from '@/frontend/api/registration';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardStats';
import type {
  ApproveRegistrationInput,
  ApproveRegistrationResult,
} from '@/frontend/types/registration';

interface ApproveRegistrationVariables {
  id: number;
  input?: ApproveRegistrationInput;
}

/**
 * Approves a pending registration request — creates a User + Student,
 * assigns the selected batch(es), and increments each batch's currentCount.
 *
 * Phase 8: accepts an optional `input.batchSelections` — sent only when
 * retrying after one or more originally-selected batches became
 * unavailable (see BatchUnavailableError in registration.service.ts).
 *
 * Invalidates ['registrations'] (the approved request leaves the pending
 * list), ['students'] (a new student now exists), AND DASHBOARD_QUERY_KEY,
 * since this changes batch occupancy and student counts shown on the
 * admin dashboard — same rationale as useTransferStudentBatch and
 * useUpdateStudentStatus.
 */
export function useApproveRegistration() {
  const queryClient = useQueryClient();

  return useMutation<ApproveRegistrationResult, unknown, ApproveRegistrationVariables>({
    mutationFn: ({ id, input }) => approveRegistration(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['registrations'] });
      void queryClient.invalidateQueries({ queryKey: ['students'] });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}