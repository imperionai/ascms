// src/components/student/receipts/StudentReceiptTableRow.tsx
//
// One row in the student's own receipt list. Presentational only.
// Download button is inert/disabled -- mirrors the admin ReceiptTableRow
// placeholder pattern ahead of Phase 7.1 (PDF download, manual share,
// WhatsApp share actions).

import Link from 'next/link';
import { Download } from 'lucide-react';
import { TableRow, TableCell } from '@/components/ui/table';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { cn } from '@/frontend/utils/cn';
import type { StudentReceiptSummary } from '@/frontend/types/student-receipt';

interface StudentReceiptTableRowProps {
  receipt: StudentReceiptSummary;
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

export function StudentReceiptTableRow({ receipt }: StudentReceiptTableRowProps) {
  const { feeRecord } = receipt.payment;

  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {receipt.receiptNumber}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {monthName(feeRecord.month)} {feeRecord.year}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        <CurrencyValue amount={receipt.payment.amount} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatDate(receipt.createdAt)}
      </TableCell>
      <TableCell>
        <Badge variant={receipt.whatsappSent ? 'default' : 'secondary'}>
          {receipt.whatsappSent ? 'Sent' : 'Not Sent'}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Link
            href={`/student/receipts/${receipt.id}`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            View
          </Link>
          {/* Inert placeholder -- wired in Phase 7.1 */}
          <Button type="button" variant="outline" size="sm" disabled title="Available in Phase 7.1">
            <Download />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
