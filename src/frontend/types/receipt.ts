// src/frontend/types/receipt.ts
//
// Mirrors the JSON shape returned by GET /api/admin/receipts exactly, as
// confirmed against src/lib/receipt/receipt.service.ts's
// `receiptSummarySelect` Prisma select clause and the route handler's
// serialization: GET /api/admin/receipts.
//
// amount/remainingBalance are strings — the route handler serializes
// Prisma.Decimal via .toString(), same convention as fee.ts/payment.ts.
//
// Phase 8.1 (StudentBatch billing + partial payments): payment.feeRecord.
// student is replaced by payment.feeRecord.studentBatch (student +
// batch/sport/coach). Every receipt now also carries remainingBalance —
// the balance AS OF that specific payment (not the fee's current
// balance), since later payments must not retroactively change what an
// earlier receipt reports. feeRecord gains status so the UI can show
// PARTIAL vs PAID per receipt.

export type PaymentMethod = 'ONLINE' | 'OFFLINE';
export type ReceiptFeeRecordStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface ReceiptStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface ReceiptSport {
  id: number;
  name: string;
}

export interface ReceiptCoach {
  id: number;
  fullName: string;
}

export interface ReceiptBatch {
  id: number;
  name: string;
  sport: ReceiptSport;
  coach: ReceiptCoach;
}

export interface ReceiptStudentBatch {
  id: number;
  student: ReceiptStudent;
  batch: ReceiptBatch;
}

export interface ReceiptFeeRecord {
  id: number;
  month: number;
  year: number;
  status: ReceiptFeeRecordStatus;
  studentBatch: ReceiptStudentBatch;
}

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
  remainingBalance: string;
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
  sportId?: number;
  batchId?: number;
  search?: string;
  year?: number;
  month?: number;
  status?: ReceiptFeeRecordStatus;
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