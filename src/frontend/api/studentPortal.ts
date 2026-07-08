// src/frontend/api/studentPortal.ts
//
// API layer for the Student Portal (student viewing/managing their own
// fees, payments, receipts, and performance history). Kept separate from
// src/frontend/api/student.ts, which is ADMIN-side Student Management —
// different actor, different route group. Mirrors coachPortal.ts in
// shape and conventions.
//
// get<T>()/post<T>() already unwrap the { success, message, data } envelope
// via unwrap() in request.ts, so these return the real payload directly.
//
// Only wraps routes confirmed via source as implemented:
//   GET  /api/student/fees
//   GET  /api/student/receipts
//   GET  /api/student/receipts/[id]
//   GET  /api/student/performance
//   POST /api/student/payments/create-order
//   POST /api/student/payments/verify
//
// Deliberately excluded, per confirmed scope:
//   - GET /api/student/profile — verified 501 stub, out of scope
//   - GET /api/student/payments — does not exist; payment history is
//     derived client-side by flattening StudentFeeRecord.payments[]
//     (locked architecture decision, no new backend endpoint)

import { get, post } from './request';
import type { StudentFeesResponse } from '@/frontend/types/student-fee';
import type {
  StudentReceiptsResponse,
  StudentReceiptDetail,
} from '@/frontend/types/student-receipt';
import type {
  CreateOrderInput,
  CreateOrderResult,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from '@/frontend/types/student-payment';
import type {
  StudentPerformanceParams,
  ListPerformanceResult,
} from '@/frontend/types/performance';

/**
 * GET /api/student/fees
 * Student identity resolved server-side from the JWT (x-user-id header),
 * never sent by the client. Returns current month + 2 prior months, with
 * OVERDUE computed server-side (never a stored value the client derives).
 */
export async function getMyFees(): Promise<StudentFeesResponse> {
  return get<StudentFeesResponse>('/student/fees');
}

/**
 * GET /api/student/receipts
 * Same 3-month window pattern as getMyFees. Student identity resolved
 * server-side.
 */
export async function getMyReceipts(): Promise<StudentReceiptsResponse> {
  return get<StudentReceiptsResponse>('/student/receipts');
}

/**
 * GET /api/student/receipts/[id]
 * Ownership enforced server-side — throws FORBIDDEN (403) via the request
 * layer if the receipt belongs to another student, surfaced through
 * parseApiError() same as every other call.
 */
export async function getMyReceiptDetail(id: number): Promise<StudentReceiptDetail> {
  return get<StudentReceiptDetail>(`/student/receipts/${id}`);
}

/**
 * GET /api/student/performance
 * Returns the authenticated student's own evaluation history, paginated.
 * Student identity is resolved server-side from the JWT — there is no
 * studentId param on this route at all (unlike the coach route), since
 * a student can only ever see their own records.
 */
export async function getMyPerformance(
  params?: StudentPerformanceParams
): Promise<ListPerformanceResult> {
  return get<ListPerformanceResult>('/student/performance', { params });
}

/**
 * POST /api/student/payments/create-order
 * Creates a Razorpay order + PENDING Payment row for the given fee record.
 * Throws (via the request layer) on 404 (fee record not found), 403 (fee
 * record belongs to another student), 409 (already paid), or 400 (waived) —
 * surfaced through parseApiError() same as every other mutation.
 */
export async function createPaymentOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  return post<CreateOrderResult>('/student/payments/create-order', input);
}

/**
 * POST /api/student/payments/verify
 * Verifies the Razorpay signature and completes the payment. Throws on 404
 * (no matching PENDING payment), 400/PAYMENT_FAILED (signature mismatch),
 * or 409 (already paid). On success the backend also generates the receipt
 * automatically — no separate client call needed.
 */
export async function verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
  return post<VerifyPaymentResult>('/student/payments/verify', input);
}