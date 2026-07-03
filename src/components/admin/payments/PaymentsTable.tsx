// src/components/admin/payments/PaymentsTable.tsx
//
// Table shell for the payments list. Handles loading (skeleton rows) and
// empty states internally — same pattern as FeesTable.
//
// No Actions column, unlike FeesTable. No per-row action exists for
// Payment — payment.service.ts exposes no update/delete/cancel route for
// an individual payment record (only list + create, confirmed from
// source). RecordOfflinePaymentAction (Batch 5) is a page-level trigger
// button, not a row action, so there's nothing to reserve a column for.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { PaymentTableRow } from './PaymentTableRow';
import type { PaymentListItem } from '@/frontend/types/payment';

interface PaymentsTableProps {
  payments: PaymentListItem[];
  isLoading: boolean;
  /** True when a method/status/student filter is active — swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 8;

export function PaymentsTable({ payments, isLoading, isFiltered }: PaymentsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student</TableHead>
          <TableHead>Period</TableHead>
          <TableHead>Method</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Paid Date</TableHead>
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
              {isFiltered ? 'No payments match your filters.' : 'No payments yet.'}
            </TableCell>
          </TableRow>
        ) : (
          payments.map((payment) => <PaymentTableRow key={payment.id} payment={payment} />)
        )}
      </TableBody>
    </Table>
  );
}