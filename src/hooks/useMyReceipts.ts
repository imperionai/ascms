// src/hooks/useMyReceipts.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getMyReceipts } from '@/frontend/api/studentPortal';
import type { StudentReceiptsResponse } from '@/frontend/types/student-receipt';

/**
 * Query key for the authenticated student's own receipts (3-month
 * window). Static key -- same convention as myFeesKey/coachStudentsKey,
 * since identity is resolved server-side and there are no client params.
 */
export const myReceiptsKey = ['student', 'receipts'] as const;

export function useMyReceipts() {
  return useQuery<StudentReceiptsResponse>({
    queryKey: myReceiptsKey,
    queryFn: getMyReceipts,
  });
}
