// src/hooks/useUpdateCoach.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateCoach } from '@/frontend/api/coach';
import type { UpdateCoachInput, CoachUpdateResult } from '@/frontend/types/coach';

interface UpdateCoachVariables {
  id: number;
  input: UpdateCoachInput;
}

/**
 * Updates a coach's editable fields (fullName, phone, specialization). On
 * success, invalidates every ['coaches'] query -- list and this coach's
 * detail both share that key prefix, same convention as useUpdateStudent.
 */
export function useUpdateCoach() {
  const queryClient = useQueryClient();

  return useMutation<CoachUpdateResult, unknown, UpdateCoachVariables>({
    mutationFn: ({ id, input }) => updateCoach(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
  });
}
