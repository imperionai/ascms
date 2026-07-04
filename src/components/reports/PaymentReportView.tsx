// src/components/reports/PaymentReportView.tsx
//
// Single owner of usePaymentReport() for the Payment Report page. Holds
// type/from/to/year state, composes PaymentReportFilters + summary cards +
// RevenueTrendChart (shared with FinancialReportView) + ExportButton.
//
// trend is empty for type === 'mode_summary' (see getPaymentReport) --
// RevenueTrendChart already renders its own "No data available" empty
// state, so no extra guard is needed here for that case; the summary cards
// remain the primary content for that type regardless.
//
// Filter state is local React state per Phase 5.8 decision #6.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import { usePaymentReport } from '@/hooks/usePaymentReport';
import { PaymentReportFilters } from './PaymentReportFilters';
import { RevenueTrendChart } from './charts/RevenueTrendChart';
import { ExportButton } from './ExportButton';
import { formatCurrency } from '@/frontend/utils/currency';
import type { PaymentReportType } from '@/frontend/types/report';

const DEFAULT_TYPE: PaymentReportType = 'mode_summary';

export function PaymentReportView() {
  const [type, setType] = useState<PaymentReportType>(DEFAULT_TYPE);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);
  const [year, setYear] = useState<number | undefined>(undefined);

  const params = { type, from, to, year };
  const { data, isPending, isError, error, refetch, isFetching } = usePaymentReport(params);

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load the payment report</p>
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
        <PaymentReportFilters
          type={type}
          from={from}
          to={to}
          year={year}
          onTypeChange={setType}
          onFromChange={setFrom}
          onToChange={setTo}
          onYearChange={setYear}
        />
        <ExportButton params={{ report: 'payments', type, from, to, year }} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">Online</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-32" />
          ) : (
            <>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {formatCurrency(data?.summary.totalOnline)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data?.summary.countOnline ?? 0} payment{data?.summary.countOnline === 1 ? '' : 's'}
              </p>
            </>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">Offline</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-32" />
          ) : (
            <>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {formatCurrency(data?.summary.totalOffline)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data?.summary.countOffline ?? 0} payment{data?.summary.countOffline === 1 ? '' : 's'}
              </p>
            </>
          )}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-muted-foreground">Grand Total</p>
          {isPending ? (
            <Skeleton className="mt-2 h-8 w-32" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {formatCurrency(data?.summary.grandTotal)}
            </p>
          )}
        </div>
      </div>

      <RevenueTrendChart
        title="Revenue Trend"
        data={data?.trend ?? []}
        isLoading={isPending}
      />
    </div>
  );
}