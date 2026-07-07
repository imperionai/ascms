// src/hooks/useMyReceiptDetail.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getMyReceiptDetail } from '@/frontend/api/studentPortal';
import type { StudentReceiptDetail } from '@/frontend/types/student-receipt';

/**
 * Query key factory for a single receipt's detail. Shares the
 * ['student', 'receipts'] prefix with myReceiptsKey so both list and
 * detail caches can be cleared together by invalidating ['student',
 * 'receipts'] alone -- same convention as studentKey sharing ['students']
 * with studentsListKey.
 */
export function myReceiptDetailKey(id: number) {
  return ['student', 'receipts', 'detail', id] as const;
}

/**
 * Fetches a single receipt owned by the authenticated student.
 * enabled: Number.isFinite(id) guards against firing with an invalid/NaN
 * id while the [id] route param is still resolving -- same convention as
 * useStudent.
 */
export function useMyReceiptDetail(id: number) {
  return useQuery<StudentReceiptDetail>({
    queryKey: myReceiptDetailKey(id),
    queryFn: () => getMyReceiptDetail(id),
    enabled: Number.isFinite(id),
  });
}
