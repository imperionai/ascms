// src/frontend/types/student-payment.ts
// NOT a distinct API response shape. No GET /api/student/payments endpoint exists
// or will be added (locked architecture decision, Phase 6.2).
// This type documents the shape produced by flattening
// StudentFeeRecord.payments[] from GET /api/student/fees on the client
// (see useMyPaymentHistory hook).
//
// Phase 8.1: feeRecord.student (VerifyPaymentResult) is replaced by
// feeRecord.studentBatch — matches payment.service.ts's paymentSelect
// reshape. totalPaid/remainingBalance added to feeRecord.
// StudentPaymentHistoryItem gains feeSport/feeBatch, carried over during
// flattening from the parent StudentFeeRecord, so the history table can
// show which sport each payment was for.

import type { FeeStatus, PaymentMethod, PaymentStatus } from './student-fee';

// ── POST /api/student/payments/create-order ──────────────────────────
// Verified against: src/app/api/student/payments/create-order/route.ts
//                    createOrderService (src/lib/payment/payment.service.ts)

export interface CreateOrderInput {
  feeRecordId: number;
}

export interface CreateOrderResult {
  orderId: string;
  amount: string;
  currency: string;
  feeRecordId: number;
  paymentId: number;
}

// ── POST /api/student/payments/verify ─────────────────────────────────
// Verified against: src/app/api/student/payments/verify/route.ts
//                    verifyPaymentService + paymentSelect (payment.service.ts)

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  feeRecordId: number;
}

export interface VerifyPaymentStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface VerifyPaymentSport {
  id: number;
  name: string;
}

export interface VerifyPaymentCoach {
  id: number;
  fullName: string;
}

export interface VerifyPaymentBatch {
  id: number;
  name: string;
  sport: VerifyPaymentSport;
  coach: VerifyPaymentCoach;
}

export interface VerifyPaymentStudentBatch {
  id: number;
  student: VerifyPaymentStudent;
  batch: VerifyPaymentBatch;
}

export interface VerifyPaymentResult {
  id: number;
  feeRecordId: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  feeRecord: {
    id: number;
    month: number;
    year: number;
    amount: string;
    status: FeeStatus;
    totalPaid: string;
    remainingBalance: string;
    studentBatch: VerifyPaymentStudentBatch;
  };
}

// ── Flattened client-side payment history item ────────────────────────

export interface StudentPaymentHistoryItem {
  id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  paidAt: string | null;
  notes: string | null;
  // Carried over from the parent StudentFeeRecord during flattening —
  // not present on the raw payment object from the API.
  feeRecordId: number;
  feeMonth: number;
  feeYear: number;
  feeSport: string;
  feeBatch: string;
}