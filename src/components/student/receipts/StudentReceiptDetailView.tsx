// src/components/student/receipts/StudentReceiptDetailView.tsx
//
// Single owner of useMyReceiptDetail(id) for the receipt detail page.
// Download button is inert -- Phase 7.1 placeholder pattern.
//
// Phase 8.1: reshaped to payment.feeRecord.studentBatch (student +
// batch/sport/coach), replacing the old flat payment.feeRecord.student.
// Adds Sport, Batch, and Coach fields, plus Remaining Balance when the
// fee is PARTIAL.

'use client';

import { Download, RefreshCw, Share2 } from 'lucide-react';
import { shareReceiptPdf } from '@/frontend/utils/shareReceipt';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardAction,
  CardContent,
} from '@/components/ui/card';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { Skeleton } from '@/components/shared/Skeleton';
import { useMyReceiptDetail } from '@/hooks/useMyReceiptDetail';
import { StudentPaymentStatusBadge } from '@/components/student/payments/StudentPaymentStatusBadge';

interface StudentReceiptDetailViewProps {
  id: number;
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

export function StudentReceiptDetailView({ id }: StudentReceiptDetailViewProps) {
  const { data: receipt, isPending, isError, error, refetch, isFetching } = useMyReceiptDetail(id);

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load this receipt</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching this receipt.'}
        </p>
        <Button
          variant="default"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="mt-4"
        >
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          {isFetching ? 'Retrying…' : 'Retry'}
        </Button>
      </div>
    );
  }

  // ── Loading state ────────────────────────────────────────────────────
  if (isPending || !receipt) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  // ── Loaded state ─────────────────────────────────────────────────────
  const { payment } = receipt;
  const { feeRecord } = payment;
  const { batch } = feeRecord.studentBatch;
  const isPartial = feeRecord.status === 'PARTIAL';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{receipt.receiptNumber}</CardTitle>
          <CardAction>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!receipt.pdfUrl}
                onClick={() => receipt.pdfUrl && window.open(receipt.pdfUrl, '_blank', 'noopener,noreferrer')}
                title={receipt.pdfUrl ? 'Download receipt PDF' : 'PDF not yet available for this receipt'}
              >
                <Download />
                Download PDF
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
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Sport</dt>
              <dd className="text-sm font-medium text-foreground">{batch.sport.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Batch</dt>
              <dd className="text-sm font-medium text-foreground">{batch.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Coach</dt>
              <dd className="text-sm text-foreground">{batch.coach.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Fee Period</dt>
              <dd className="text-sm font-medium text-foreground">
                {monthName(feeRecord.month)} {feeRecord.year}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Amount</dt>
              <dd className="text-sm font-medium text-foreground">
                <CurrencyValue amount={payment.amount} />
              </dd>
            </div>
            {isPartial && (
              <div>
                <dt className="text-xs text-muted-foreground">Remaining Balance</dt>
                <dd className="text-sm font-medium text-foreground">
                  <CurrencyValue amount={receipt.remainingBalance} />
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-muted-foreground">Payment Method</dt>
              <dd className="text-sm text-foreground">{formatMethod(payment.method)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payment Status</dt>
              <dd>
                <StudentPaymentStatusBadge status={payment.status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Paid At</dt>
              <dd className="text-sm text-foreground">{formatDateTime(payment.paidAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">WhatsApp Delivery</dt>
              <dd>
                <Badge variant={receipt.whatsappSent ? 'default' : 'secondary'}>
                  {receipt.whatsappSent
                    ? `Sent${receipt.whatsappSentAt ? ` · ${formatDateTime(receipt.whatsappSentAt)}` : ''}`
                    : 'Not Sent'}
                </Badge>
              </dd>
            </div>
            {payment.razorpayPaymentId && (
              <div>
                <dt className="text-xs text-muted-foreground">Razorpay Payment ID</dt>
                <dd className="text-sm text-foreground">{payment.razorpayPaymentId}</dd>
              </div>
            )}
            {payment.notes && (
              <div>
                <dt className="text-xs text-muted-foreground">Notes</dt>
                <dd className="text-sm text-foreground">{payment.notes}</dd>
              </div>
            )}
          </dl>

          {!receipt.pdfUrl && (
            <p className="text-xs text-muted-foreground">
              PDF is not yet available for this receipt. It will appear here once generated.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}