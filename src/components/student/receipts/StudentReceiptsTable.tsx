// src/components/student/receipts/StudentReceiptsTable.tsx
//
// Table shell for the student's own receipt list. Handles loading
// (skeleton rows) and empty states internally.
//
// Phase 8.1: added Sport / Batch and Remaining Balance columns (8 columns
// total, was 6).

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { StudentReceiptTableRow } from './StudentReceiptTableRow';
import type { StudentReceiptSummary } from '@/frontend/types/student-receipt';

interface StudentReceiptsTableProps {
  receipts: StudentReceiptSummary[];
  isLoading: boolean;
}

const COLUMN_COUNT = 8;
const SKELETON_ROW_COUNT = 3;

export function StudentReceiptsTable({ receipts, isLoading }: StudentReceiptsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Receipt No.</TableHead>
          <TableHead>Sport / Batch</TableHead>
          <TableHead>Fee Period</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Remaining Balance</TableHead>
          <TableHead>Issued</TableHead>
          <TableHead>WhatsApp</TableHead>
          <TableHead>Action</TableHead>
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
        ) : receipts.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              No receipts in the last 3 months.
            </TableCell>
          </TableRow>
        ) : (
          receipts.map((receipt) => (
            <StudentReceiptTableRow key={receipt.id} receipt={receipt} />
          ))
        )}
      </TableBody>
    </Table>
  );
}