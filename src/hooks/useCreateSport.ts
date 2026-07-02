// src/hooks/useCreateSport.ts

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createSport } from '@/frontend/api/sport'
import { sportsListKey } from './useSports'
import type { CreateSportInput, CreateSportResult } from '@/frontend/types/sport'

export function useCreateSport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSportInput): Promise<CreateSportResult> =>
      createSport(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: sportsListKey(),
      })
    },
  })
}