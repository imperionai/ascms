// src/frontend/types/student-fee.ts
// Verified against: src/app/api/student/fees/route.ts
//                    src/lib/fee/fee.service.ts (getStudentFeesService, resolveFeeStatus)
// GET /api/student/fees returns { fees: StudentFeeRecord[] }
// Prisma.Decimal amount fields are serialized to string in the route layer.
// status is computed server-side (OVERDUE derived from PENDING + dueDate < now),
// never a stored enum value the client needs to derive itself.

export type FeeStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'WAIVED';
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

export interface StudentFeeRecord {
  id: number;
  month: number;
  year: number;
  amount: string;
  dueDate: string;
  status: FeeStatus;
  createdAt: string;
  payments: StudentFeePayment[];
}

export interface StudentFeesResponse {
  fees: StudentFeeRecord[];
}
