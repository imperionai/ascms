// src/hooks/useSports.ts

import { useQuery } from '@tanstack/react-query'
import { listSports } from '@/frontend/api/sport'
import type { ListSportsParams, SportsListResult } from '@/frontend/types/sport'

export const sportsListKey = (params?: ListSportsParams) => ['sports', 'list', params] as const

export function useSports(params?: ListSportsParams) {
  return useQuery({
    queryKey: sportsListKey(params),
    queryFn: () => listSports(params ?? {}),
  })
}