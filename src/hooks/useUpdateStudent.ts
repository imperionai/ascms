// src/hooks/useUpdateStudent.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateStudent } from '@/frontend/api/student';
import type { StudentUpdateInput, StudentUpdateResult } from '@/frontend/types/student';

interface UpdateStudentVariables {
  id: number;
  input: StudentUpdateInput;
}

/**
 * Updates a student's editable fields (fullName, phone, address,
 * guardianName, guardianPhone). On success, invalidates every ['students']
 * query — list and this student's detail both share that key prefix, so one
 * call clears both caches.
 */
export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation<StudentUpdateResult, unknown, UpdateStudentVariables>({
    mutationFn: ({ id, input }) => updateStudent(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
}
