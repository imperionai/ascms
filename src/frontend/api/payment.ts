// src/frontend/api/payment.ts
//
// API layer for admin Payment Management. Mirrors src/frontend/api/fee.ts,
// coach.ts, and batch.ts in shape and conventions — thin wrappers around
// the typed get/post helpers in request.ts, no business logic here.
//
// Only wraps the two payment routes confirmed via source:
//   GET  /api/admin/payments          (src/app/api/admin/payments/route.ts)
//   POST /api/admin/payments/offline  (src/app/api/admin/payments/offline/route.ts)
//
// Deliberately excluded, per confirmed scope:
//   - /api/payments/* — verified from source as unimplemented 501 stubs,
//     not active endpoints.
//   - /api/student/payments/create-order, /api/student/payments/verify —
//     Phase 6.2 (Student Portal), out of scope for admin Payment
//     Management.
// No detail (GET /[id]), update, or delete API — none of these exist as
// wrapped routes here; payment.service.ts has no such route handlers in
// scope for 5.7B.

import { get, post } from './request';
import type {
  PaymentsListResult,
  ListPaymentsParams,
  OfflinePaymentInput,
  OfflinePaymentResult,
} from '@/frontend/types/payment';

/**
 * GET /api/admin/payments
 * Undefined params are omitted from the query string by axios — matches
 * the route handler's `?? undefined` handling on each param.
 */
export async function listPayments(params: ListPaymentsParams): Promise<PaymentsListResult> {
  return get<PaymentsListResult>('/admin/payments', { params });
}

/**
 * POST /api/admin/payments/offline
 * Records a manual/cash payment for a fee record. Throws on 404 if the
 * fee record doesn't exist, 409 if it's already paid, 400 if it's waived
 * or the amount doesn't match the fee amount exactly (see
 * offlinePaymentService's guards).
 */
export async function recordOfflinePayment(
  input: OfflinePaymentInput,
): Promise<OfflinePaymentResult> {
  return post<OfflinePaymentResult>('/admin/payments/offline', input);
}