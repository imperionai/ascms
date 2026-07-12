// src/components/student/dashboard/RecentReceiptsCard.tsx
//
// Displays the "Recent Receipts" list as a simple list rather than stat
// cards -- variable-length data doesn't fit the fixed 4-column stat grid
// used by DashboardSection's default gridClassName.
//
// Phase 8.1: reshaped to receipt.payment.feeRecord.studentBatch, shows
// sport alongside the fee period.

import Link from 'next/link';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import type { StudentReceiptSummary } from '@/frontend/types/student-receipt';

interface RecentReceiptsCardProps {
  receipts: StudentReceiptSummary[];
}

function monthName(month: number): string {
  return new Date(2000, month - 1, 1).toLocaleString('en-IN', { month: 'long' });
}

export function RecentReceiptsCard({ receipts }: RecentReceiptsCardProps) {
  if (receipts.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">No receipts in the last 3 months.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <ul className="divide-y divide-border">
        {receipts.map((receipt) => (
          <li key={receipt.id} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <Link
                href={`/student/receipts/${receipt.id}`}
                className="truncate text-sm font-medium text-foreground hover:underline"
              >
                {receipt.receiptNumber}
              </Link>
              <p className="truncate text-xs text-muted-foreground">
                {receipt.payment.feeRecord.studentBatch.batch.sport.name} ·{' '}
                {monthName(receipt.payment.feeRecord.month)} {receipt.payment.feeRecord.year}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium text-muted-foreground">
              <CurrencyValue amount={receipt.payment.amount} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}