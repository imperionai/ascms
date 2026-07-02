// src/hooks/useResetCoachPassword.ts
'use client';

import { useMutation } from '@tanstack/react-query';
import { resetCoachPassword } from '@/frontend/api/coach';
import type {
  ResetCoachPasswordInput,
  ResetCoachPasswordResult,
} from '@/frontend/types/coach';

interface ResetCoachPasswordVariables {
  id: number;
  input: ResetCoachPasswordInput;
}

/**
 * Sets a new password for an existing coach. No cache invalidation -- a
 * password reset doesn't change anything displayed in the UI (list or
 * detail), unlike every other coach mutation.
 */
export function useResetCoachPassword() {
  return useMutation<ResetCoachPasswordResult, unknown, ResetCoachPasswordVariables>({
    mutationFn: ({ id, input }) => resetCoachPassword(id, input),
  });
}
