// src/hooks/useRejectRegistration.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rejectRegistration } from '@/frontend/api/registration';
import type {
  RejectRegistrationInput,
  RejectRegistrationResult,
} from '@/frontend/types/registration';

interface RejectRegistrationVariables {
  id: number;
  input: RejectRegistrationInput;
}

/**
 * Rejects a pending registration request. Only invalidates ['registrations']
 * — unlike approve, rejection never creates a student or touches batch
 * occupancy (currentCount is only incremented on approval), so students/
 * dashboard invalidation isn't needed here.
 */
export function useRejectRegistration() {
  const queryClient = useQueryClient();

  return useMutation<RejectRegistrationResult, unknown, RejectRegistrationVariables>({
    mutationFn: ({ id, input }) => rejectRegistration(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['registrations'] });
    },
  });
}