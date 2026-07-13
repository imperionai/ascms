// src/frontend/types/report.ts
//
// Wire types for the Reports & Analytics module (Phase 5.8). Mirrors the
// JSON shapes returned by src/app/api/admin/reports/**/route.ts exactly.
// Dashboard stats (GET /api/admin/reports) are explicitly OUT of scope --
// that endpoint belongs to Phase 5.2 (src/frontend/types/dashboard.ts) and
// is not touched here.
//
// All monetary fields are strings -- the route handlers serialize
// Prisma.Decimal via .toString(), same convention as every other module.
// All five report endpoints, plus the shared export endpoint, are covered.

// ── Financial Report ────────────────────────────────────────────────────
// GET /api/admin/reports/financial

export type FinancialReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export interface FinancialReportParams {
  period?: FinancialReportPeriod;
  year?: number;
  month?: number;
  from?: string; // YYYY-MM-DD
  to?: string;   // YYYY-MM-DD
}

export interface FinancialBreakdownItem {
  label: string;
  amount: string;
  count: number;
  online: string;
  offline: string;
}

export interface FinancialReportResult {
  period: string;
  from: string;
  to: string;
  summary: {
    totalAmount: string;
    count: number;
  };
  breakdown: FinancialBreakdownItem[];
}

// ── Student Report ──────────────────────────────────────────────────────
// GET /api/admin/reports/students

export type StudentReportType = 'active' | 'inactive' | 'new_registrations' | 'pending_fees';

export interface StudentReportParams {
  type?: StudentReportType;
  from?: string; // only meaningful when type === 'new_registrations'
  to?: string;
  search?: string;
  sportId?: number;
  batchId?: number;
}

/**
 * Phase 8.1 Batch 8a: replaces the old singular batch/sport fields — a
 * student can have several active enrollments, and every one of them is
 * represented here, not just the first.
 */
export interface StudentReportActiveBatch {
  batchName: string;
  sportName: string;
}

export interface StudentReportRow {
  id: number;
  fullName: string;
  username: string;
  phone: string;
  joiningDate: string; // ISO date string
  status: string;
  activeBatches: StudentReportActiveBatch[];
  /** Only non-null when type === 'pending_fees'. */
  pendingFees: string | null;
}

export interface StudentReportResult {
  type: string;
  total: number;
  students: StudentReportRow[];
}

// ── Batch Report ─────────────────────────────────────────────────────────
// GET /api/admin/reports/batches

export type BatchReportType = 'occupancy' | 'coach' | 'sport';

export interface BatchReportParams {
  type?: BatchReportType;
  sportId?: number;
  coachId?: number;
}

export interface BatchReportRow {
  id: number;
  name: string;
  sport: string;
  coach: string;
  maxCapacity: number;
  currentCount: number;
  occupancy: number; // percentage 0–100
  monthlyFee: string;
  isActive: boolean;
}

export interface BatchReportResult {
  type: string;
  batches: BatchReportRow[];
}

// ── Payment Report ───────────────────────────────────────────────────────
// GET /api/admin/reports/payments
//
// NOTE: as of the current backend implementation, 'revenue_trend' and
// 'monthly_comparison' execute identical logic (verified from
// report.service.ts). Both are kept as distinct selectable types per
// Phase 5.8 decision #5 -- the frontend mirrors the full API contract
// regardless of current backend behavior, for forward-compatibility.

export type PaymentReportType = 'mode_summary' | 'revenue_trend' | 'monthly_comparison';

export interface PaymentReportParams {
  type?: PaymentReportType;
  from?: string;
  to?: string;
  year?: number;
}

export interface PaymentTrendItem {
  label: string;
  amount: string;
  count: number;
}

export interface PaymentReportResult {
  type: string;
  summary: {
    totalOnline: string;
    totalOffline: string;
    countOnline: number;
    countOffline: number;
    grandTotal: string;
  };
  /** Empty when type === 'mode_summary'. Populated for the other two types. */
  trend: PaymentTrendItem[];
}

// ── Receipt Report ───────────────────────────────────────────────────────
// GET /api/admin/reports/receipts
//
// NOTE: as of the current backend implementation, all three type values
// ('summary' | 'pdf_stats' | 'whatsapp_stats') return an identical shape
// and computation (verified from report.service.ts). Kept distinct in the
// UI per Phase 5.8 decision #5, same rationale as PaymentReportType above.

export type ReceiptReportType = 'summary' | 'pdf_stats' | 'whatsapp_stats';

export interface ReceiptReportParams {
  type?: ReceiptReportType;
  from?: string;
  to?: string;
}

export interface ReceiptReportResult {
  type: string;
  total: number;
  pdfGenerated: number;
  pdfPending: number;
  whatsappSent: number;
  whatsappPending: number;
}

// ── Export ───────────────────────────────────────────────────────────────
// GET /api/admin/reports/export
//
// Returns raw text/csv, not a JSON envelope -- there is no "result" type
// here, only the request params. report.ts's buildReportExportUrl()
// consumes this shape to construct the download URL directly (bypassing
// the get/post/put/patch JSON-unwrapping helpers in request.ts entirely).
//
// `type` is deliberately a plain string here, matching exportReportSchema's
// z.string() (not a per-report enum) -- the backend validator itself does
// not narrow this field beyond `report`.

export type ExportReportKind = 'financial' | 'students' | 'batches' | 'payments' | 'receipts';

export interface ExportReportParams {
  report: ExportReportKind;
  period?: FinancialReportPeriod;
  year?: number;
  month?: number;
  from?: string;
  to?: string;
  type?: string;
  sportId?: number;
  coachId?: number;
}