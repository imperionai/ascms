// src/components/student/receipts/StudentReceiptTableRow.tsx
//
// One row in the student's own receipt list. Presentational only.
// Download/Share buttons are gated on receipt.pdfUrl being present.
//
// Phase 8.1: reshaped to receipt.payment.feeRecord.studentBatch, adds
// Sport / Batch and Remaining Balance columns.

import Link from 'next/link';
import { Download, Share2 } from 'lucide-react';
import { TableRow, TableCell } from '@/components/ui/table';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { cn } from '@/frontend/utils/cn';
import type { StudentReceiptSummary } from '@/frontend/types/student-receipt';
import { shareReceiptPdf } from '@/frontend/utils/shareReceipt';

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
  const { batch } = feeRecord.studentBatch;
  const isPartial = feeRecord.status === 'PARTIAL';

  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {receipt.receiptNumber}
      </TableCell>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">{batch.sport.name}</p>
          <p className="truncate text-xs text-muted-foreground">{batch.name}</p>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {monthName(feeRecord.month)} {feeRecord.year}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        <CurrencyValue amount={receipt.payment.amount} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {isPartial ? <CurrencyValue amount={receipt.remainingBalance} /> : '—'}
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!receipt.pdfUrl}
            onClick={() => receipt.pdfUrl && window.open(receipt.pdfUrl, '_blank', 'noopener,noreferrer')}
            title={receipt.pdfUrl ? 'Download receipt PDF' : 'PDF not yet available for this receipt'}
            aria-label="Download PDF"
          >
            <Download />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!receipt.pdfUrl}
            onClick={() => receipt.pdfUrl && shareReceiptPdf(receipt.pdfUrl, receipt.receiptNumber)}
            title={receipt.pdfUrl ? 'Share receipt' : 'PDF not yet available for this receipt'}
            aria-label="Manual share"
          >
            <Share2 />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}