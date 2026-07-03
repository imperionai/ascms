// src/components/admin/payments/PaymentTableRow.tsx
//
// One row in the payments table. Fully presentational, props-driven —
// no data fetching, no mutation, no actions. Unlike FeeTableRow, there
// is no Actions cell here at all (see PaymentsTable's file comment for
// why no per-row action exists for Payment).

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

  return (
    <TableRow>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {payment.feeRecord.student.fullName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            @{payment.feeRecord.student.user.username}
          </p>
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
        {payment.paidAt ? format(parseISO(payment.paidAt), 'MMM d, yyyy') : '—'}
      </TableCell>
    </TableRow>
  );
}