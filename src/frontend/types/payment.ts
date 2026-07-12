// src/frontend/types/payment.ts
//
// Mirrors the JSON shapes returned by the Payment Management API exactly,
// as confirmed against src/lib/payment/payment.service.ts's shared
// `paymentSelect` Prisma select clause and the two route handlers'
// serialization:
//   GET  /api/admin/payments          (src/app/api/admin/payments/route.ts)
//   POST /api/admin/payments/offline  (src/app/api/admin/payments/offline/route.ts)
//
// amount/totalPaid/remainingBalance are strings — the route handlers
// serialize Prisma.Decimal via .toString(), same convention as fee.ts.
//
// Phase 8.1 (StudentBatch billing + partial payments): feeRecord.student
// is replaced by feeRecord.studentBatch (student + batch/sport/coach).
// feeRecord gains totalPaid/remainingBalance, computed dynamically by the
// backend, never stored. FeeStatus gains PARTIAL. offlinePaymentSchema no
// longer requires amount to match the fee exactly — partial payments are
// supported for OFFLINE payments only; Razorpay (ONLINE) always collects
// the full remaining balance automatically, with no user-entered amount.

export type PaymentMethod = 'ONLINE' | 'OFFLINE';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentFeeRecordStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface PaymentStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface PaymentSport {
  id: number;
  name: string;
}

export interface PaymentCoach {
  id: number;
  fullName: string;
}

export interface PaymentBatch {
  id: number;
  name: string;
  sport: PaymentSport;
  coach: PaymentCoach;
}

export interface PaymentStudentBatch {
  id: number;
  student: PaymentStudent;
  batch: PaymentBatch;
}

export interface PaymentFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  status: PaymentFeeRecordStatus;
  totalPaid: string;
  remainingBalance: string;
  studentBatch: PaymentStudentBatch;
}

// -- List response / Offline payment result ------------------------------
// Both GET /api/admin/payments (per-item) and POST /api/admin/payments/
// offline (single result) serialize this exact same shape.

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

export type OfflinePaymentResult = PaymentListItem;

// -- List params ----------------------------------------------------------
// Mirrors listPaymentsSchema in src/lib/validators/payment.ts exactly.

export interface ListPaymentsParams {
  page?: number;
  limit?: number;
  feeRecordId?: number;
  studentId?: number;
  sportId?: number;
  batchId?: number;
  search?: string;
  method?: PaymentMethod;
  status?: PaymentStatus;
}

// -- Offline payment input -------------------------------------------------
// Mirrors offlinePaymentSchema in src/lib/validators/payment.ts exactly.
// amount is now a partial-payment-capable value: any positive number up
// to the fee's current remaining balance. The exact-match restriction is
// gone entirely — see offlinePaymentService.

export interface OfflinePaymentInput {
  feeRecordId: number;
  amount: number;
  notes?: string;
}