// src/hooks/useUpdateSport.ts

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateSport } from '@/frontend/api/sport'
import { sportsListKey } from './useSports'
import type { UpdateSportInput, UpdateSportResult } from '@/frontend/types/sport'

export function useUpdateSport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateSportInput }): Promise<UpdateSportResult> =>
      updateSport(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: sportsListKey(),
      })
    },
  })
}