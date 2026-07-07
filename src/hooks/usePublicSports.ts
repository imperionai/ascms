// src/hooks/usePublicSports.ts

import { useQuery } from '@tanstack/react-query'
import { listPublicSports } from '@/frontend/api/registration'
import type { PublicSport } from '@/frontend/types/registration'

export const publicSportsKey = ['public', 'sports'] as const

export function usePublicSports() {
  return useQuery<PublicSport[]>({
    queryKey: publicSportsKey,
    queryFn: listPublicSports,
  })
}