// src/frontend/types/student-payment.ts
// NOT a distinct API response shape. No GET /api/student/payments endpoint exists
// or will be added (locked architecture decision, Phase 6.2).
// This type documents the shape produced by flattening
// StudentFeeRecord.payments[] from GET /api/student/fees on the client
// (see useMyPaymentHistory hook, Batch 3).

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
    student: {
      id: number;
      fullName: string;
      user: {
        username: string;
      };
    };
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
}
