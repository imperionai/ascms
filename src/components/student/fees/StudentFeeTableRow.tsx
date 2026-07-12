// src/components/student/fees/StudentFeeTableRow.tsx
//
// One row in the student's own fee list. Presentational only -- no data
// fetching. onPayClick is invoked with the fee record's id and amount;
// the actual create-order -> checkout -> verify flow is wired by the
// page content component.
//
// Phase 8.1: adds a Sport / Batch column -- a student can now have
// several fee records for the same month, one per sport. PARTIAL fees are
// payable (Pay Now correctly requests only the remaining balance via
// createOrderService), and show remaining balance under the amount.

import { TableRow, TableCell } from '@/components/ui/table';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { StudentFeeStatusBadge } from './StudentFeeStatusBadge';
import { PayNowButton } from './PayNowButton';
import type { StudentFeeRecord } from '@/frontend/types/student-fee';

interface StudentFeeTableRowProps {
  fee: StudentFeeRecord;
  onPayClick: (fee: StudentFeeRecord) => void;
  isPaying?: boolean;
}

function monthName(month: number): string {
  return new Date(2000, month - 1, 1).toLocaleString('en-IN', { month: 'long' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const PAYABLE_STATUSES = new Set(['PENDING', 'OVERDUE', 'PARTIAL']);

export function StudentFeeTableRow({ fee, onPayClick, isPaying = false }: StudentFeeTableRowProps) {
  const isPayable = PAYABLE_STATUSES.has(fee.status);
  const { batch } = fee.studentBatch;

  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {monthName(fee.month)} {fee.year}
      </TableCell>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">{batch.sport.name}</p>
          <p className="truncate text-xs text-muted-foreground">{batch.name}</p>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">
        <div>
          <CurrencyValue amount={fee.amount} />
          {fee.status === 'PARTIAL' && (
            <p className="text-xs text-muted-foreground">
              <CurrencyValue amount={fee.remainingBalance} /> due
            </p>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{formatDate(fee.dueDate)}</TableCell>
      <TableCell>
        <StudentFeeStatusBadge status={fee.status} />
      </TableCell>
      <TableCell>
        {isPayable ? (
          <PayNowButton onClick={() => onPayClick(fee)} isLoading={isPaying} />
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  );
}