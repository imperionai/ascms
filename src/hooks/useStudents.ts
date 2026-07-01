// src/hooks/useStudents.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listStudents } from '@/frontend/api/student';
import type { StudentsListResult, ListStudentsParams } from '@/frontend/types/student';

/**
 * Query key factory for the students list. Includes params so each distinct
 * page/filter/search combination caches separately. All students queries
 * (list + detail) share the ['students', ...] prefix so a single
 * invalidateQueries({ queryKey: ['students'] }) call — done after every
 * mutation — clears both without two separate calls.
 */
export function studentsListKey(params: ListStudentsParams) {
  return ['students', 'list', params] as const;
}

/**
 * Fetches a paginated, filtered list of students.
 * Inherits global TanStack Query defaults from Providers.tsx (staleTime,
 * refetchOnWindowFocus, retry) — no overrides here, same as useDashboardStats.
 */
export function useStudents(params: ListStudentsParams) {
  return useQuery<StudentsListResult>({
    queryKey: studentsListKey(params),
    queryFn: () => listStudents(params),
  });
}
