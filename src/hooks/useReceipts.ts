// src/hooks/useReceipts.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { listReceipts } from '@/frontend/api/receipt';
import type { ReceiptsListResult, ListReceiptsParams } from '@/frontend/types/receipt';

/**
 * Query key factory for the receipts list. Includes params so each
 * distinct page/filter combination caches separately — same convention
 * as feesListKey/paymentsListKey.
 */
export function receiptsListKey(params: ListReceiptsParams) {
  return ['receipts', 'list', params] as const;
}

export function useReceipts(params: ListReceiptsParams) {
  return useQuery<ReceiptsListResult>({
    queryKey: receiptsListKey(params),
    queryFn: () => listReceipts(params),
  });
}