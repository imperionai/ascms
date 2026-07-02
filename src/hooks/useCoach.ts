// src/hooks/useCoach.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getCoach } from '@/frontend/api/coach';
import type { CoachDetail } from '@/frontend/types/coach';

/**
 * Query key factory for a single coach's detail. Shares the ['coaches']
 * prefix with coachesListKey so both list and detail caches are cleared
 * together by invalidateQueries({ queryKey: ['coaches'] }).
 */
export function coachKey(id: number) {
  return ['coaches', 'detail', id] as const;
}

/**
 * enabled: Number.isFinite(id) guards against firing with an invalid/NaN id
 * while the [id] route param is still resolving -- same guard as useStudent.
 */
export function useCoach(id: number) {
  return useQuery<CoachDetail>({
    queryKey: coachKey(id),
    queryFn: () => getCoach(id),
    enabled: Number.isFinite(id),
  });
}
