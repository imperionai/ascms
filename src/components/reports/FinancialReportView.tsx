// src/components/reports/FinancialReportView.tsx
//
// Single owner of useFinancialReport() for the Financial Report page.
// Holds period/year/month/from/to state, composes FinancialReportFilters +
// summary cards + RevenueTrendChart + ExportButton, and handles loading/
// error/retry -- same structure as BatchesPageContent, adapted for a
// read-only report (no pagination, no create action).
//
// Filter state is local React state per Phase 5.8 decision #6 (not URL
// search params).

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import { useFinancialReport } from '@/hooks/useFinancialReport';
import { FinancialReportFilters } from './FinancialReportFilters';
import { RevenueTrendChart } from './charts/RevenueTrendChart';
import { ExportButton } from './ExportButton';
import { formatCurrency } from '@/frontend/utils/currency';
import { useState } from 'react';
import type { FinancialReportPeriod } from '@/frontend/types/report';

const DEFAULT_PERIOD: FinancialReportPeriod = 'monthly';

export function FinancialReportView() {
  const [period, setPeriod] = useState<FinancialReportPeriod>(DEFAULT_PERIOD);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [month, setMonth] = useState<number | undefined>(undefined);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);

  const params = { period, year, month, from, to };
  const { data, isPending, isError, error, refetch, isFetching } = useFinancialReport(params);

  // period===custom requires both from and to (financialReportSchema's
  // .refine()) -- guard the query from firing with an incomplete range
  // rather than letting it 400.
  const isCustomIncomplete = period === 'custom' && (!from || !to);

  function handlePeriodChange(next: FinancialReportPeriod) {
    setPeriod(next);
    // Reset period-specific fields when switching -- a leftover month
    // value from 'daily' shouldn't silently apply if the user switches to
    // 'weekly', etc.
    setYear(undefined);
    setMonth(undefined);
    setFrom(undefined);
    setTo(undefined);
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load the financial report</p>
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

  const isLoading = isPending || isCustomIncomplete;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FinancialReportFilters
          period={period}
          year={year}
          month={month}
          from={from}
          to={to}
          onPeriodChange={handlePeriodChange}
          onYearChange={setYear}
          onMonthChange={setMonth}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        <ExportButton
          params={{
            report: 'financial',
            period,
            year,
            month,
            from,
            to,
          }}
        />
      </div>

      {isCustomIncomplete ? (
        <div className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Select both a start and end date for a custom range.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-medium text-muted-foreground">Total Collected</p>
              {isLoading ? (
                <Skeleton className="mt-2 h-8 w-32" />
              ) : (
                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {formatCurrency(data?.summary.totalAmount)}
                </p>
              )}
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-medium text-muted-foreground">Payments</p>
              {isLoading ? (
                <Skeleton className="mt-2 h-8 w-20" />
              ) : (
                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {data?.summary.count ?? 0}
                </p>
              )}
            </div>
          </div>

          <RevenueTrendChart
            title="Collections by Period"
            data={data?.breakdown ?? []}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}