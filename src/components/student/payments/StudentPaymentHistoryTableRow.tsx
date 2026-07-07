// src/components/student/payments/StudentPaymentHistoryTableRow.tsx
//
// One row in the student's flattened payment history. Presentational
// only. feeMonth/feeYear/feeRecordId are carried over from the parent
// fee during flattening in useMyPaymentHistory -- not present on the raw
// payment object from the API.

import { TableRow, TableCell } from '@/components/ui/table';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { StudentPaymentStatusBadge } from './StudentPaymentStatusBadge';
import type { StudentPaymentHistoryItem } from '@/frontend/types/student-payment';

interface StudentPaymentHistoryTableRowProps {
  payment: StudentPaymentHistoryItem;
}

function monthName(month: number): string {
  return new Date(2000, month - 1, 1).toLocaleString('en-IN', { month: 'long' });
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMethod(method: string): string {
  return method.charAt(0) + method.slice(1).toLowerCase();
}

export function StudentPaymentHistoryTableRow({ payment }: StudentPaymentHistoryTableRowProps) {
  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {monthName(payment.feeMonth)} {payment.feeYear}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        <CurrencyValue amount={payment.amount} />
      </TableCell>
      <TableCell className="text-sm text-foreground">{formatMethod(payment.method)}</TableCell>
      <TableCell>
        <StudentPaymentStatusBadge status={payment.status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatDateTime(payment.paidAt)}
      </TableCell>
    </TableRow>
  );
}
