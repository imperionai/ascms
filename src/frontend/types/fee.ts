// src/frontend/types/fee.ts
//
// Mirrors the JSON shapes returned by the Fee Management API exactly, as
// confirmed against src/lib/fee/fee.service.ts's Prisma `select` clauses
// and the three route handlers' serialization:
//   GET   /api/admin/fees            (src/app/api/admin/fees/route.ts)
//   POST  /api/admin/fees/generate   (src/app/api/admin/fees/generate/route.ts)
//   PATCH /api/admin/fees/[id]/waive (src/app/api/admin/fees/[id]/waive/route.ts)
//
// amount is a string — the route handlers serialize Prisma.Decimal via
// .toString(), same convention as batch.ts's monthlyFee and coach.ts's
// batch entries.
//
// FeeListItemStudent is verified against fee.service.ts's `select` block
// in both listFeesService and waiveFeeService — both select exactly
// { id, fullName, user: { username } } and nothing else. No other nested
// fields exist on this object in either response.

export type FeeStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface FeeListItemStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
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
  student: FeeListItemStudent;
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
 * src/app/api/admin/fees/generate/route.ts — all primitives, no Decimal
 * fields, no string conversion needed.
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
 *
 * method/status are typed here as the literal unions confirmed in
 * prisma/schema.prisma's PaymentMethod/PaymentStatus enums and
 * src/lib/validators/payment.ts's listPaymentsSchema — fee.service.ts's
 * own PaymentSummary interface types these loosely as `string`, but the
 * runtime values are always one of these enum members (verified: the
 * select is a direct, untransformed pull from Payment's own enum
 * columns — no remapping happens before these fields are returned).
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
 * updatedAt and payments[] — fields the list response (FeeListItem) does
 * not have.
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
  student: FeeListItemStudent;
  payments: FeeWaivePaymentSummary[];
}