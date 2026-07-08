// src/frontend/types/receipt.ts
//
// Mirrors the JSON shape returned by GET /api/admin/receipts exactly, as
// confirmed against src/lib/receipt/receipt.service.ts's `receiptSummarySelect`
// Prisma select clause (shared by listReceiptsService and
// getStudentReceiptsService) and the route handler's serialization:
//   GET /api/admin/receipts (src/app/api/admin/receipts/route.ts)
//
// receiptDetailSelect (used by getReceiptService, i.e. GET /api/admin/
// receipts/[id]) is a materially wider shape — extra payment fields
// (status, razorpayOrderId, razorpayPaymentId, notes), extra student
// fields (phone, guardianName), and feeRecord.amount. Deliberately not
// modeled here: 5.7C has no detail page, and nothing in this phase
// reuses that shape.
//
// No Phase 7.1 integration types (PDF generation triggers, WhatsApp
// send triggers, branding) — pdfUrl/whatsappSent below are plain data
// fields already present in the verified response, not integration
// contracts; the actions that operate on them are out of scope here.
//
// amount is a string — the route handler serializes Prisma.Decimal via
// .toString(), same convention as fee.ts/payment.ts.

export type PaymentMethod = 'ONLINE' | 'OFFLINE';

/**
 * Nested student shape — verified identical to FeeListItemStudent and
 * PaymentFeeRecordStudent (all three select exactly
 * { id, fullName, user: { username } }).
 */
export interface ReceiptFeeRecordStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

/**
 * receiptSummarySelect's nested feeRecord select is narrower than
 * PaymentFeeRecord — no amount, no status. Only these three fields plus
 * student.
 */
export interface ReceiptFeeRecord {
  id: number;
  month: number;
  year: number;
  student: ReceiptFeeRecordStudent;
}

/**
 * receiptSummarySelect's nested payment select is also narrower than
 * PaymentListItem — no status field.
 */
export interface ReceiptPayment {
  id: number;
  method: PaymentMethod;
  amount: string;
  paidAt: string | null; // ISO date string
  feeRecord: ReceiptFeeRecord;
}

// -- List response --------------------------------------------------------

export interface ReceiptListItem {
  id: number;
  receiptNumber: string;
  year: number;
  sequence: number;
  pdfUrl: string | null;
  whatsappSent: boolean;
  createdAt: string; // ISO date string
  payment: ReceiptPayment;
}

export interface ReceiptsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReceiptsListResult {
  receipts: ReceiptListItem[];
  pagination: ReceiptsPagination;
}

// -- List params ----------------------------------------------------------
// Mirrors listReceiptsSchema in src/lib/validators/receipt.ts exactly.

export interface ListReceiptsParams {
  page?: number;
  limit?: number;
  studentId?: number;
  year?: number;
  month?: number;
}
// -- WhatsApp resend response ----------------------------------------------
// Mirrors the successResponse payload from
// POST /api/admin/receipts/[id]/whatsapp exactly.

export interface ResendWhatsAppResult {
  id: number;
  receiptNumber: string;
  pdfUrl: string | null;
  whatsappSent: boolean;
  whatsappSentAt: string | null;
}
