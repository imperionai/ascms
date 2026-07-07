// src/hooks/useMyFees.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getMyFees } from '@/frontend/api/studentPortal';
import type { StudentFeesResponse } from '@/frontend/types/student-fee';

/**
 * Query key for the authenticated student's own fee records. No params
 * exist for this endpoint (identity is resolved server-side from the
 * JWT), so this is a static key -- same convention as coachStudentsKey.
 */
export const myFeesKey = ['student', 'fees'] as const;

export function useMyFees() {
  return useQuery<StudentFeesResponse>({
    queryKey: myFeesKey,
    queryFn: getMyFees,
  });
}
