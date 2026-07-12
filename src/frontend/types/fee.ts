// src/frontend/types/fee.ts
//
// Mirrors the JSON shapes returned by the Fee Management API exactly, as
// confirmed against src/lib/fee/fee.service.ts's Prisma `select` clauses
// and the three route handlers' serialization:
//   GET   /api/admin/fees            (src/app/api/admin/fees/route.ts)
//   POST  /api/admin/fees/generate   (src/app/api/admin/fees/generate/route.ts)
//   PATCH /api/admin/fees/[id]/waive (src/app/api/admin/fees/[id]/waive/route.ts)
//
// amount/totalPaid/remainingBalance are strings — the route handlers
// serialize Prisma.Decimal via .toString(), same convention as batch.ts's
// monthlyFee and coach.ts's batch entries.
//
// Phase 8.1 (StudentBatch billing redesign): FeeRecord belongs to
// StudentBatch now, not Student directly — the old flat `student` field
// is replaced by a nested `studentBatch` carrying both student and
// batch/sport/coach. totalPaid/remainingBalance are computed dynamically
// by the backend from Payment records, never stored — they arrive as
// plain string fields on every fee response, same serialization
// convention as amount. FeeStatus gains PARTIAL.

export type FeeStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface FeeStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface FeeSport {
  id: number;
  name: string;
}

export interface FeeCoach {
  id: number;
  fullName: string;
}

export interface FeeBatch {
  id: number;
  name: string;
  sport: FeeSport;
  coach: FeeCoach;
}

export interface FeeStudentBatch {
  id: number;
  student: FeeStudent;
  batch: FeeBatch;
}

// -- List response ----------------------------------------------------
// Matches FeeRecordSummary (fee.service.ts) as serialized by
// src/app/api/admin/fees/route.ts's GET handler.

export interface FeeListItem {
  id: number;
  month: number;
  year: number;
  amount: string;
  dueDate: string; // ISO date string
  status: FeeStatus;
  createdAt: string; // ISO date string
  totalPaid: string;
  remainingBalance: string;
  studentBatch: FeeStudentBatch;
}

export interface FeesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FeesListResult {
  fees: FeeListItem[];
  pagination: FeesPagination;
}

// -- List params --------------------------------------------------------
// Mirrors listFeesSchema in src/lib/validators/fee.ts exactly.

export interface ListFeesParams {
  page?: number;
  limit?: number;
  studentId?: number;
  sportId?: number;
  batchId?: number;
  search?: string;
  month?: number;
  year?: number;
  status?: FeeStatus;
}

// -- Generate -----------------------------------------------------------
// Mirrors generateFeeSchema in src/lib/validators/fee.ts exactly.

export interface GenerateFeesInput {
  month: number;
  year: number;
}

/**
 * Matches FeeGenerationResult (fee.service.ts) as serialized by
 * src/app/api/admin/fees/generate/route.ts. Phase 8.1: blockedMultiBatch
 * removed entirely — every active StudentBatch is independently
 * billable, so there is nothing left to surface as blocked.
 */
export interface GenerateFeesResult {
  month: number;
  year: number;
  generated: number;
  skipped: number;
  total: number;
}

// -- Waive ----------------------------------------------------------------
// waiveFeeSchema's body is `{}` (src/lib/validators/fee.ts) — id comes
// from the route param only.

export type WaiveFeeInput = Record<string, never>;

/**
 * One entry in WaiveFeeResult.payments. Matches PaymentSummary
 * (fee.service.ts) exactly: { id, method, status, amount, paidAt, notes }.
 */
export interface FeeWaivePaymentSummary {
  id: number;
  method: 'ONLINE' | 'OFFLINE';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  amount: string;
  paidAt: string | null; // ISO date string
  notes: string | null;
}

/**
 * Matches FeeRecordDetail (fee.service.ts) as serialized by
 * src/app/api/admin/fees/[id]/waive/route.ts's PATCH handler. Includes
 * updatedAt and payments[] — fields the list response (FeeListItem)
 * does not have.
 */
export interface WaiveFeeResult {
  id: number;
  month: number;
  year: number;
  amount: string;
  dueDate: string; // ISO date string
  status: FeeStatus;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  totalPaid: string;
  remainingBalance: string;
  studentBatch: FeeStudentBatch;
  payments: FeeWaivePaymentSummary[];
}