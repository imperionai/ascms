// src/frontend/types/student-receipt.ts
// Verified against: src/app/api/student/receipts/route.ts
//                    src/app/api/student/receipts/[id]/route.ts
//                    src/lib/receipt/receipt.service.ts
//                      (receiptSummarySelect used for list, receiptDetailSelect used for detail)
//
// ASSUMPTION FLAGGED: pdfUrl typed as `string | null` because PDF generation
// failure must never block receipt creation (per requirements), implying a
// receipt row can exist without a PDF. Not confirmed against the Prisma
// Receipt model schema directly — confirm if this needs correcting.

import type { PaymentMethod, PaymentStatus } from './student-fee';

// ── List shape (GET /api/student/receipts) ──────────────────────────

export interface StudentReceiptListStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface StudentReceiptListFeeRecord {
  id: number;
  month: number;
  year: number;
  student: StudentReceiptListStudent;
}

export interface StudentReceiptListPayment {
  id: number;
  method: PaymentMethod;
  amount: string;
  paidAt: string | null;
  feeRecord: StudentReceiptListFeeRecord;
}

export interface StudentReceiptSummary {
  id: number;
  receiptNumber: string;
  year: number;
  sequence: number;
  pdfUrl: string | null;
  whatsappSent: boolean;
  createdAt: string;
  payment: StudentReceiptListPayment;
}

export interface StudentReceiptsResponse {
  receipts: StudentReceiptSummary[];
}

// ── Detail shape (GET /api/student/receipts/[id]) ────────────────────

export interface StudentReceiptDetailStudent {
  id: number;
  fullName: string;
  phone: string;
  guardianName: string | null;
  user: {
    username: string;
  };
}

export interface StudentReceiptDetailFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  student: StudentReceiptDetailStudent;
}

export interface StudentReceiptDetailPayment {
  id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  notes: string | null;
  feeRecord: StudentReceiptDetailFeeRecord;
}

export interface StudentReceiptDetail {
  id: number;
  receiptNumber: string;
  year: number;
  sequence: number;
  pdfUrl: string | null;
  whatsappSent: boolean;
  whatsappSentAt: string | null;
  createdAt: string;
  updatedAt: string;
  payment: StudentReceiptDetailPayment;
}
