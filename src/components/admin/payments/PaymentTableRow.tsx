// src/components/admin/payments/PaymentTableRow.tsx
//
// One row in the payments table. Fully presentational, props-driven —
// no data fetching, no mutation, no actions.
//
// Phase 8.1: reshaped to payment.feeRecord.studentBatch (student +
// batch/sport/coach), replacing the old flat payment.feeRecord.student.
// Adds Sport / Batch and Remaining Balance columns per the locked
// architecture's display spec.

import { format, parseISO } from 'date-fns';
import { TableRow, TableCell } from '@/components/ui/table';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import type { PaymentListItem, PaymentMethod } from '@/frontend/types/payment';

interface PaymentTableRowProps {
  payment: PaymentListItem;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
};

export function PaymentTableRow({ payment }: PaymentTableRowProps) {
  const period = format(
    new Date(payment.feeRecord.year, payment.feeRecord.month - 1, 1),
    'MMMM yyyy',
  );
  const { student, batch } = payment.feeRecord.studentBatch;
  const isPartial = payment.feeRecord.status === 'PARTIAL';

  return (
    <TableRow>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {student.fullName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            @{student.user.username}
          </p>
        </div>
      </TableCell>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">{batch.sport.name}</p>
          <p className="truncate text-xs text-muted-foreground">{batch.name}</p>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">{period}</TableCell>
      <TableCell className="text-sm text-foreground">
        {METHOD_LABELS[payment.method]}
      </TableCell>
      <TableCell>
        <PaymentStatusBadge status={payment.status} />
      </TableCell>
      <TableCell className="text-sm text-foreground">₹{payment.amount}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {isPartial ? `₹${payment.feeRecord.remainingBalance}` : '—'}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {payment.paidAt ? format(parseISO(payment.paidAt), 'MMM d, yyyy') : '—'}
      </TableCell>
    </TableRow>
  );
}