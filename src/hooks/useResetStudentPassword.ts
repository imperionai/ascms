// src/hooks/useResetStudentPassword.ts
'use client';

import { useMutation } from '@tanstack/react-query';
import { resetStudentPassword } from '@/frontend/api/student';
import type {
  ResetStudentPasswordInput,
  ResetStudentPasswordResult,
} from '@/frontend/types/student';

interface ResetStudentPasswordVariables {
  id: number;
  input: ResetStudentPasswordInput;
}

/**
 * Sets a new password for an existing student. No cache invalidation -- a
 * password reset doesn't change anything displayed in the UI (list or
 * detail), unlike every other student mutation.
 */
export function useResetStudentPassword() {
  return useMutation<ResetStudentPasswordResult, unknown, ResetStudentPasswordVariables>({
    mutationFn: ({ id, input }) => resetStudentPassword(id, input),
  });
}