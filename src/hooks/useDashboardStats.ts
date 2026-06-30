// src/frontend/hooks/useDashboardStats.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { getDashboardStats } from '@/frontend/api/report';
import type { DashboardStats } from '@/frontend/types/dashboard';

/**
 * Query key for the admin dashboard snapshot.
 * Single source of truth — reuse this constant for any future
 * invalidation (e.g. after a payment is recorded elsewhere in the app).
 */
export const DASHBOARD_QUERY_KEY = ['dashboard'] as const;

/**
 * Fetches and caches the admin dashboard snapshot.
 *
 * Inherits global defaults from Providers.tsx (staleTime: 30s,
 * refetchOnWindowFocus: true, no retry on 4xx). No overrides here —
 * the dashboard has no reason to diverge from those defaults yet.
 */
export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: getDashboardStats,
  });
}