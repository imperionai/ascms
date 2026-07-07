// src/hooks/useCoachStudents.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getCoachStudents } from '@/frontend/api/coachPortal';
import type { CoachStudentsResult } from '@/frontend/types/coachPortal';

/**
 * Query key for the coach's own student list. No params exist for this
 * endpoint (identity is resolved server-side from the JWT), so this is a
 * static key rather than a factory -- unlike coachesListKey, which varies
 * by filter/search params.
 */
export const coachStudentsKey = ['coach', 'students'] as const;

export function useCoachStudents() {
  return useQuery<CoachStudentsResult>({
    queryKey: coachStudentsKey,
    queryFn: getCoachStudents,
  });
}