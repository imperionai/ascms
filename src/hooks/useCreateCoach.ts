// src/hooks/useCreateCoach.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCoach } from '@/frontend/api/coach';
import type { CreateCoachInput, CreateCoachResult } from '@/frontend/types/coach';

/**
 * Creates a new coach (User + Coach in one backend transaction). On success,
 * invalidates every ['coaches'] query so the new coach appears in the list
 * immediately. No detail-page invalidation needed -- a coach that didn't
 * exist has no stale detail cache to clear.
 */
export function useCreateCoach() {
  const queryClient = useQueryClient();

  return useMutation<CreateCoachResult, unknown, CreateCoachInput>({
    mutationFn: (input) => createCoach(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
  });
}
