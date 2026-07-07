// src/hooks/useRegistrations.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listRegistrations } from '@/frontend/api/registration';
import type {
  RegistrationsListResult,
  ListRegistrationsParams,
} from '@/frontend/types/registration';

/**
 * Query key factory for the registrations list. Includes params so each
 * distinct page/status filter combination caches separately — same
 * pattern as studentsListKey in useStudents.ts.
 */
export function registrationsListKey(params: ListRegistrationsParams) {
  return ['registrations', 'list', params] as const;
}

export function useRegistrations(params: ListRegistrationsParams) {
  return useQuery<RegistrationsListResult>({
    queryKey: registrationsListKey(params),
    queryFn: () => listRegistrations(params),
  });
}