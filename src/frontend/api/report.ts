// src/frontend/api/report.ts
//
// API layer for the Reports & Analytics module. Dashboard stats
// (GET /api/admin/reports) was the original Phase 5.2 endpoint here --
// preserved as-is below. Phase 5.8 adds the five report endpoints plus
// the CSV export URL builder, mirroring src/frontend/api/batch.ts and
// coach.ts in shape and conventions -- thin typed wrappers around get()
// from request.ts, no business logic here.

import { get } from './request';
import type { DashboardStats } from '@/frontend/types/dashboard';
import type {
  FinancialReportParams,
  FinancialReportResult,
  StudentReportParams,
  StudentReportResult,
  BatchReportParams,
  BatchReportResult,
  PaymentReportParams,
  PaymentReportResult,
  ReceiptReportParams,
  ReceiptReportResult,
  ExportReportParams,
} from '@/frontend/types/report';

/**
 * Fetches the full admin dashboard snapshot: counts, fee/payment/receipt
 * aggregates, 7/30-day revenue series, and top lists.
 *
 * No query params — the backend always returns the complete snapshot.
 * (Phase 5.2 — unchanged by Phase 5.8.)
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  return get<DashboardStats>('/admin/reports');
}

// ── Phase 5.8: Financial / Student / Batch / Payment / Receipt reports ──

/**
 * GET /api/admin/reports/financial
 * Undefined params are omitted from the query string by axios -- matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function getFinancialReport(
  params: FinancialReportParams,
): Promise<FinancialReportResult> {
  return get<FinancialReportResult>('/admin/reports/financial', { params });
}

/**
 * GET /api/admin/reports/students
 */
export async function getStudentReport(
  params: StudentReportParams,
): Promise<StudentReportResult> {
  return get<StudentReportResult>('/admin/reports/students', { params });
}

/**
 * GET /api/admin/reports/batches
 */
export async function getBatchReport(
  params: BatchReportParams,
): Promise<BatchReportResult> {
  return get<BatchReportResult>('/admin/reports/batches', { params });
}

/**
 * GET /api/admin/reports/payments
 */
export async function getPaymentReport(
  params: PaymentReportParams,
): Promise<PaymentReportResult> {
  return get<PaymentReportResult>('/admin/reports/payments', { params });
}

/**
 * GET /api/admin/reports/receipts
 */
export async function getReceiptReport(
  params: ReceiptReportParams,
): Promise<ReceiptReportResult> {
  return get<ReceiptReportResult>('/admin/reports/receipts', { params });
}

// ── Export ───────────────────────────────────────────────────────────────
// GET /api/admin/reports/export returns raw text/csv with a
// Content-Disposition attachment header -- a direct browser navigation
// (anchor href) triggers the download correctly and carries the auth
// cookie automatically. There is nothing to unwrap and no JSON to parse,
// so this deliberately does NOT go through get()/request.ts -- it only
// builds a URL string.

const API_BASE = '/api';

/**
 * Builds the full export URL for a given report + its current filter
 * params. Omits undefined values entirely rather than serializing them as
 * the literal string "undefined".
 */
export function buildReportExportUrl(params: ExportReportParams): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value));
    }
  }

  return `${API_BASE}/admin/reports/export?${searchParams.toString()}`;
}