// src/components/student/fees/StudentFeesTable.tsx
//
// Table shell for the student's own fee list. Handles loading (skeleton
// rows) and empty states internally. No search/filter params -- this
// endpoint always returns the fixed 3-month window.
//
// Phase 8.1: added a Sport / Batch column (6 columns total, was 5).

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { StudentFeeTableRow } from './StudentFeeTableRow';
import type { StudentFeeRecord } from '@/frontend/types/student-fee';

interface StudentFeesTableProps {
  fees: StudentFeeRecord[];
  isLoading: boolean;
  onPayClick: (fee: StudentFeeRecord) => void;
  payingFeeId?: number | null;
}

const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 3;

export function StudentFeesTable({
  fees,
  isLoading,
  onPayClick,
  payingFeeId = null,
}: StudentFeesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Month</TableHead>
          <TableHead>Sport / Batch</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Status</TableHead>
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
        ) : fees.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              No fee records for the last 3 months.
            </TableCell>
          </TableRow>
        ) : (
          fees.map((fee) => (
            <StudentFeeTableRow
              key={fee.id}
              fee={fee}
              onPayClick={onPayClick}
              isPaying={payingFeeId === fee.id}
            />
          ))
        )}
      </TableBody>
    </Table>
  );
}