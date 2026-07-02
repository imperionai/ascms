// src/hooks/useUpdateSportStatus.ts

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateSportStatus } from '@/frontend/api/sport'
import { sportsListKey } from './useSports'
import type { SportStatusUpdateInput, SportStatusUpdateResult } from '@/frontend/types/sport'

export function useUpdateSportStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: SportStatusUpdateInput }): Promise<SportStatusUpdateResult> =>
      updateSportStatus(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: sportsListKey(),
      })
    },
  })
}