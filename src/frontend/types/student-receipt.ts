// src/frontend/types/student-receipt.ts
// Verified against: src/app/api/student/receipts/route.ts
//                    src/app/api/student/receipts/[id]/route.ts
//                    src/lib/receipt/receipt.service.ts
//                      (receiptSummarySelect used for list, receiptDetailSelect used for detail)
//
// pdfUrl is `string | null` because PDF generation failure must never
// block receipt creation — a receipt row can exist without a PDF.
// Confirmed against the Prisma Receipt model schema directly (pdfUrl
// String?).
//
// Phase 8.1 (StudentBatch billing + partial payments): feeRecord.student
// is replaced by feeRecord.studentBatch (student + batch/sport/coach) in
// both list and detail shapes, matching receipt.service.ts's reshape.
// List items gain remainingBalance (the balance AS OF that specific
// payment, not the fee's current balance). feeRecord gains status so the
// UI can show PARTIAL vs PAID.

export type PaymentMethod = 'ONLINE' | 'OFFLINE';
export type ReceiptFeeRecordStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'WAIVED';

// ── List shape (GET /api/student/receipts) ──────────────────────────

export interface StudentReceiptListStudent {
  id: number;
  fullName: string;
  user: {
    username: string;
  };
}

export interface StudentReceiptSport {
  id: number;
  name: string;
}

export interface StudentReceiptCoach {
  id: number;
  fullName: string;
}

export interface StudentReceiptBatch {
  id: number;
  name: string;
  sport: StudentReceiptSport;
  coach: StudentReceiptCoach;
}

export interface StudentReceiptStudentBatch {
  id: number;
  student: StudentReceiptListStudent;
  batch: StudentReceiptBatch;
}

export interface StudentReceiptListFeeRecord {
  id: number;
  month: number;
  year: number;
  status: ReceiptFeeRecordStatus;
  studentBatch: StudentReceiptStudentBatch;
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
  remainingBalance: string;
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

export interface StudentReceiptDetailStudentBatch {
  id: number;
  student: StudentReceiptDetailStudent;
  batch: StudentReceiptBatch;
}

export interface StudentReceiptDetailFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  status: ReceiptFeeRecordStatus;
  studentBatch: StudentReceiptDetailStudentBatch;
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

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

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
  remainingBalance: string;
  payment: StudentReceiptDetailPayment;
}