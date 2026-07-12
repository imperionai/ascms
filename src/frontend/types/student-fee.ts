// src/frontend/types/student-fee.ts
// Verified against: src/app/api/student/fees/route.ts
//                    src/lib/fee/fee.service.ts (getStudentFeesService, resolveFeeStatus)
// GET /api/student/fees returns { fees: StudentFeeRecord[] }
// Prisma.Decimal amount/totalPaid/remainingBalance fields are serialized to
// string in the route layer.
// status is computed server-side (OVERDUE derived from PENDING + dueDate < now),
// never a stored enum value the client needs to derive itself.
//
// Phase 8.1 (StudentBatch billing + partial payments): FeeStatus gains
// PARTIAL. Every fee record now carries studentBatch (sport/batch/coach
// labeling) — a student can have several concurrent fee records for the
// same month, one per sport, and previously had no way to tell them apart.
// totalPaid/remainingBalance are computed dynamically by the backend, never
// stored.

export type FeeStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'WAIVED';
export type PaymentMethod = 'ONLINE' | 'OFFLINE';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface StudentFeePayment {
  id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  paidAt: string | null;
  notes: string | null;
}

export interface StudentFeeSport {
  name: string;
}

export interface StudentFeeCoach {
  fullName: string;
}

export interface StudentFeeBatch {
  name: string;
  sport: StudentFeeSport;
  coach: StudentFeeCoach;
}

export interface StudentFeeStudentBatch {
  batch: StudentFeeBatch;
}

export interface StudentFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  dueDate: string;
  status: FeeStatus;
  createdAt: string;
  totalPaid: string;
  remainingBalance: string;
  studentBatch: StudentFeeStudentBatch;
  payments: StudentFeePayment[];
}

export interface StudentFeesResponse {
  fees: StudentFeeRecord[];
}