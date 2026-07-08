// src/components/admin/receipts/ReceiptTableRow.tsx
//
// One row in the receipts table. Presentational, props-driven — no data
// fetching, no mutation.
//
// Includes three placeholder action buttons (Download PDF, Manual Share,
// WhatsApp Share) per confirmed 5.7C scope. All three are fully inert:
// disabled, no onClick, no dialog, no hook behind them. The integrations
// themselves (PDF download, share flows) are Phase 7.1 — nothing here
// should be wired to pdfUrl or any other conditional logic that would
// imply partial functionality.
//
// WhatsApp delivery status (whatsappSent) is a plain boolean, not a
// multi-state enum like FeeStatus/PaymentStatus, so it's rendered inline
// here rather than via a dedicated *StatusBadge component.

import { format } from 'date-fns';
import { Download, Share2, MessageCircle } from 'lucide-react';
import { TableRow, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ReceiptListItem } from '@/frontend/types/receipt';
import { shareReceiptPdf } from '@/frontend/utils/shareReceipt';
import { toast } from 'sonner';
import { useResendReceiptWhatsApp } from '@/hooks/useResendReceiptWhatsApp';
import { parseApiError } from '@/frontend/utils/errors';

interface ReceiptTableRowProps {
  receipt: ReceiptListItem;
}


export function ReceiptTableRow({ receipt }: ReceiptTableRowProps) {
  const resendWhatsApp = useResendReceiptWhatsApp();

  function handleResendWhatsApp() {
    if (resendWhatsApp.isPending) return;
    resendWhatsApp.mutate(receipt.id, {
      onSuccess: () => {
        toast.success('Receipt resent via WhatsApp');
      },
      onError: (error) => {
        const { message } = parseApiError(error);
        toast.error(message || 'Failed to resend receipt via WhatsApp');
      },
    });
  }
  const period = format(
    new Date(receipt.payment.feeRecord.year, receipt.payment.feeRecord.month - 1, 1),
    'MMMM yyyy',
  );

  return (
    <TableRow>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {receipt.payment.feeRecord.student.fullName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            @{receipt.payment.feeRecord.student.user.username}
          </p>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">{receipt.receiptNumber}</TableCell>
      <TableCell className="text-sm text-foreground">{period}</TableCell>
      <TableCell className="text-sm text-foreground">₹{receipt.payment.amount}</TableCell>
      <TableCell>
        <Badge variant={receipt.whatsappSent ? 'default' : 'secondary'}>
          {receipt.whatsappSent ? 'Sent' : 'Not sent'}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!receipt.pdfUrl || resendWhatsApp.isPending}
            onClick={handleResendWhatsApp}
            title={receipt.pdfUrl ? 'Resend receipt via WhatsApp' : 'PDF not yet available for this receipt'}
            aria-label="WhatsApp share"
          >
            <MessageCircle />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
