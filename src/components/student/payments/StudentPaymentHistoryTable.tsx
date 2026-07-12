// src/components/student/payments/StudentPaymentHistoryTable.tsx
//
// Table shell for the student's flattened payment history. Handles
// loading (skeleton rows) and empty states internally.
//
// Phase 8.1: added Sport / Batch column (6 columns total, was 5).

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { StudentPaymentHistoryTableRow } from './StudentPaymentHistoryTableRow';
import type { StudentPaymentHistoryItem } from '@/frontend/types/student-payment';

interface StudentPaymentHistoryTableProps {
  payments: StudentPaymentHistoryItem[];
  isLoading: boolean;
}

const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 3;

export function StudentPaymentHistoryTable({
  payments,
  isLoading,
}: StudentPaymentHistoryTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Fee Period</TableHead>
          <TableHead>Sport / Batch</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Method</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Paid At</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
            <TableRow key={i}>
              {Array.from({ length: COLUMN_COUNT }, (_, j) => (
                <TableCell key={j}>
                  <Skeleton className="h-4 w-full max-w-32" />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : payments.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              No payment attempts in the last 3 months.
            </TableCell>
          </TableRow>
        ) : (
          payments.map((payment) => (
            <StudentPaymentHistoryTableRow key={payment.id} payment={payment} />
          ))
        )}
      </TableBody>
    </Table>
  );
}