// src/components/admin/receipts/ReceiptsTable.tsx
//
// Table shell for the receipts list. Handles loading (skeleton rows) and
// empty states internally — same pattern as FeesTable/PaymentsTable.
//
// Phase 8.1: added Sport / Batch, Coach, and Remaining Balance columns
// (9 columns total, was 6) per the locked architecture's display spec.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { ReceiptTableRow } from './ReceiptTableRow';
import type { ReceiptListItem } from '@/frontend/types/receipt';

interface ReceiptsTableProps {
  receipts: ReceiptListItem[];
  isLoading: boolean;
  /** True when a year/month/student filter is active — swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 9;
const SKELETON_ROW_COUNT = 8;

export function ReceiptsTable({ receipts, isLoading, isFiltered }: ReceiptsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student</TableHead>
          <TableHead>Sport / Batch</TableHead>
          <TableHead>Coach</TableHead>
          <TableHead>Receipt No.</TableHead>
          <TableHead>Period</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Remaining Balance</TableHead>
          <TableHead>WhatsApp</TableHead>
          <TableHead className="sr-only">Actions</TableHead>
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
              {isFiltered ? 'No receipts match your filters.' : 'No receipts yet.'}
            </TableCell>
          </TableRow>
        ) : (
          receipts.map((receipt) => <ReceiptTableRow key={receipt.id} receipt={receipt} />)
        )}
      </TableBody>
    </Table>
  );
}