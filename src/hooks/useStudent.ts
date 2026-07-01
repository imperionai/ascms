// src/hooks/useStudent.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getStudent } from '@/frontend/api/student';
import type { StudentDetail } from '@/frontend/types/student';

/**
 * Query key factory for a single student's detail. Shares the ['students']
 * prefix with studentsListKey so both list and detail caches are cleared
 * together by invalidateQueries({ queryKey: ['students'] }).
 */
export function studentKey(id: number) {
  return ['students', 'detail', id] as const;
}

/**
 * Fetches a single student's full profile.
 * enabled: Number.isFinite(id) guards against firing with an invalid/NaN id
 * while the [id] route param is still resolving.
 */
export function useStudent(id: number) {
  return useQuery<StudentDetail>({
    queryKey: studentKey(id),
    queryFn: () => getStudent(id),
    enabled: Number.isFinite(id),
  });
}
