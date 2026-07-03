// src/frontend/types/payment.ts
//
// Mirrors the JSON shapes returned by the Payment Management API exactly,
// as confirmed against src/lib/payment/payment.service.ts's shared
// `paymentSelect` Prisma select clause and the two route handlers'
// serialization:
//   GET  /api/admin/payments          (src/app/api/admin/payments/route.ts)
//   POST /api/admin/payments/offline  (src/app/api/admin/payments/offline/route.ts)
//
// Deliberately scoped to ONLY these two routes, per confirmed scope:
// the legacy /api/payments/* stubs are unimplemented 501s (verified from
// source), and createOrderService/verifyPaymentService's routes
// (POST /api/student/payments/create-order, POST /api/student/payments/
// verify) are Phase 6.2 (Student Portal) — out of scope here. No types
// for CreateOrderResult/VerifyPaymentInput are included in this file.
//
// amount is a string — the route handlers serialize Prisma.Decimal via
// .toString(), same convention as fee.ts.

export type PaymentMethod = 'ONLINE' | 'OFFLINE';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

/**
 * Nested student shape inside feeRecord — verified identical to
 * fee.service.ts's FeeListItemStudent (both select exactly
 * { id, fullName, user: { username } }), but kept as its own named type
 * here since it belongs to a different parent object in this module's
 * response shape, not because the fields differ.
 */
export interface PaymentFeeRecordStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

/**
 * feeRecord.status here is the RAW FeeRecord.status column value,
 * selected directly by paymentSelect with no transformation — unlike
 * fee.service.ts's listFeesService/waiveFeeService, which pass status
 * through resolveFeeStatus() before returning it. payment.service.ts
 * never imports or calls resolveFeeStatus() — OVERDUE is computed
 * lazily elsewhere, not here. Practically, this means 'OVERDUE' will not
 * appear as a value in this field even though it's a valid member of the
 * FeeStatus enum — a payment's feeRecord will only ever show 'PENDING',
 * 'PAID', or 'WAIVED' here. Kept as the full 4-value union below anyway,
 * since that's what the Prisma column type actually is — narrowing it
 * would be asserting business behavior this file isn't the source of
 * truth for.
 */
export type PaymentFeeRecordStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface PaymentFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  status: PaymentFeeRecordStatus;
  student: PaymentFeeRecordStudent;
}

// -- List response / Offline payment result ------------------------------
// Both GET /api/admin/payments (per-item) and POST /api/admin/payments/
// offline (single result) serialize this exact same shape — both route
// handlers spread payment.service.ts's paymentSelect fields identically,
// field for field, with no differences between the two.

export interface PaymentListItem {
  id: number;
  feeRecordId: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null; // ISO date string
  notes: string | null;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  feeRecord: PaymentFeeRecord;
}

export interface PaymentsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaymentsListResult {
  payments: PaymentListItem[];
  pagination: PaymentsPagination;
}

/**
 * POST /api/admin/payments/offline returns the exact same shape as one
 * PaymentListItem — confirmed by comparing both route handlers' response
 * objects field by field, not assumed.
 */
export type OfflinePaymentResult = PaymentListItem;

// -- List params ----------------------------------------------------------
// Mirrors listPaymentsSchema in src/lib/validators/payment.ts exactly.

export interface ListPaymentsParams {
  page?: number;
  limit?: number;
  feeRecordId?: number;
  studentId?: number;
  method?: PaymentMethod;
  status?: PaymentStatus;
}

// -- Offline payment input -------------------------------------------------
// Mirrors offlinePaymentSchema in src/lib/validators/payment.ts exactly.

export interface OfflinePaymentInput {
  feeRecordId: number;
  amount: number;
  notes?: string;
}