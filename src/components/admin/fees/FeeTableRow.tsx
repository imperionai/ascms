// src/components/admin/fees/FeeTableRow.tsx
//
// One row in the fees table. Presentational except for the Waive action,
// which is conditionally rendered based on fee.status — see
// WaiveFeeAction's file comment for why PAID/WAIVED/PARTIAL rows don't
// get one.
//
// Phase 8.1: reshaped to fee.studentBatch (student + batch/sport/coach),
// replacing the old flat fee.student. Adds a Sport / Batch column, and
// shows the remaining balance under the amount when a fee is PARTIAL.

import { format, parseISO } from 'date-fns';
import { TableRow, TableCell } from '@/components/ui/table';
import { FeeStatusBadge } from './FeeStatusBadge';
import { WaiveFeeAction } from './WaiveFeeAction';
import type { FeeListItem, FeeStatus } from '@/frontend/types/fee';

interface FeeTableRowProps {
  fee: FeeListItem;
}

const WAIVABLE_STATUSES: ReadonlySet<FeeStatus> = new Set(['PENDING', 'OVERDUE']);

export function FeeTableRow({ fee }: FeeTableRowProps) {
  const period = format(new Date(fee.year, fee.month - 1, 1), 'MMMM yyyy');
  const isWaivable = WAIVABLE_STATUSES.has(fee.status);
  const { student, batch } = fee.studentBatch;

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
        <div>
          ₹{fee.amount}
          {fee.status === 'PARTIAL' && (
            <p className="text-xs text-muted-foreground">₹{fee.remainingBalance} due</p>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(fee.dueDate), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        <FeeStatusBadge status={fee.status} />
      </TableCell>
      <TableCell>
        {isWaivable && <WaiveFeeAction feeId={fee.id} studentName={student.fullName} />}
      </TableCell>
    </TableRow>
  );
}