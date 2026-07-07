// src/hooks/usePublicBatches.ts

import { useQuery } from '@tanstack/react-query'
import { listPublicBatches } from '@/frontend/api/registration'
import type { PublicBatch } from '@/frontend/types/registration'

/**
 * Dependent on sportId — no sport selected yet means no batch fetch.
 * Mirrors useBatchOptions's enabled-gating pattern, but here it's driven
 * by form state (selected sport) rather than a dialog's open state.
 */
export const publicBatchesKey = (sportId: number | undefined) =>
  ['public', 'batches', sportId] as const

export function usePublicBatches(sportId: number | undefined) {
  return useQuery<PublicBatch[]>({
    queryKey: publicBatchesKey(sportId),
    queryFn: () => listPublicBatches(sportId as number),
    enabled: sportId !== undefined,
  })
}