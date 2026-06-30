// src/frontend/api/report.ts
//
// API layer for admin reports. Currently only the dashboard snapshot
// endpoint exists on the backend (GET /api/admin/reports) — financial,
// student, batch, payment, receipt, and CSV export routes are not yet
// implemented server-side and are out of scope for this module until
// their route handlers exist.

import { get } from './request';
import type { DashboardStats } from '@/frontend/types/dashboard';

/**
 * Fetches the full admin dashboard snapshot: counts, fee/payment/receipt
 * aggregates, 7/30-day revenue series, and top lists.
 *
 * No query params — the backend always returns the complete snapshot.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  return get<DashboardStats>('/admin/reports');
}