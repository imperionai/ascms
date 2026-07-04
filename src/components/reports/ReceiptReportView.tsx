// src/components/reports/ReceiptReportView.tsx
//
// Single owner of useReceiptReport() for the Receipt Report page. Holds
// type/from/to state, composes ReceiptReportFilters + summary cards +
// ExportButton. No chart here -- ReceiptReportResult is purely count-based
// (total/pdfGenerated/pdfPending/whatsappSent/whatsappPending), unlike the
// Financial/Payment reports which have a time-series breakdown to plot.
//
// Filter state is local React state per Phase 5.8 decision #6.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import { useReceiptReport } from '@/hooks/useReceiptReport';
import { ReceiptReportFilters } from './ReceiptReportFilters';
import { ExportButton } from './ExportButton';
import type { ReceiptReportType } from '@/frontend/types/report';

const DEFAULT_TYPE: ReceiptReportType = 'summary';

export function ReceiptReportView() {
  const [type, setType] = useState<ReceiptReportType>(DEFAULT_TYPE);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);

  const params = { type, from, to };
  const { data, isPending, isError, error, refetch, isFetching } = useReceiptReport(params);

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load the receipt report</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the report.'}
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ReceiptReportFilters
          type={type}
          from={from}
          to={to}
          onTypeChange={setType}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        <ExportButton params={{ report: 'receipts', type, from, to }} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">Total Receipts</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">{data?.total ?? 0}</p>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">PDF Generated</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data?.pdfGenerated ?? 0}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">PDF Pending</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data?.pdfPending ?? 0}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">WhatsApp Sent</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data?.whatsappSent ?? 0}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">WhatsApp Pending</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data?.whatsappPending ?? 0}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}