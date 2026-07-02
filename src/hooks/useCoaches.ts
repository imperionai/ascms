// src/hooks/useCoaches.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listCoaches } from '@/frontend/api/coach';
import type { CoachesListResult, ListCoachesParams } from '@/frontend/types/coach';

/**
 * Query key factory for the coaches list. Includes params so each distinct
 * page/filter/search combination caches separately -- same convention as
 * studentsListKey.
 */
export function coachesListKey(params: ListCoachesParams) {
  return ['coaches', 'list', params] as const;
}

export function useCoaches(params: ListCoachesParams) {
  return useQuery<CoachesListResult>({
    queryKey: coachesListKey(params),
    queryFn: () => listCoaches(params),
  });
}
