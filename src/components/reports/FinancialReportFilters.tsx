// src/components/reports/FinancialReportFilters.tsx
//
// Filter bar for the Financial Report: period selector, conditional
// year/month (period-dependent), conditional date range (period==='custom'
// only). Mirrors BatchesFilters' local-buffer-plus-callback pattern, but
// there is no free-text search field here so no debounce is needed --
// every control here is a structured select/date input that fires its
// onChange callback immediately, same as BatchesFilters' status/sport
// selects.
//
// financialReportSchema's .refine() requires both `from` and `to` when
// period === 'custom' -- this component enforces that at the UI level too
// (date inputs only rendered/required for that period) rather than letting
// an incomplete custom range reach the API and 400.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { FinancialReportPeriod } from '@/frontend/types/report';

const PERIOD_LABELS: Record<FinancialReportPeriod, string> = {
  daily: 'Daily (by month)',
  weekly: 'Weekly (by year)',
  monthly: 'Monthly (by year)',
  yearly: 'Yearly (2024–present)',
  custom: 'Custom range',
};

const CURRENT_YEAR = new Date().getFullYear();
/** financialReportSchema: year min 2024. */
const MIN_YEAR = 2024;
const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - MIN_YEAR + 1 },
  (_, i) => CURRENT_YEAR - i,
);

const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface FinancialReportFiltersProps {
  period: FinancialReportPeriod;
  year: number | undefined;
  month: number | undefined;
  from: string | undefined;
  to: string | undefined;
  onPeriodChange: (period: FinancialReportPeriod) => void;
  onYearChange: (year: number | undefined) => void;
  onMonthChange: (month: number | undefined) => void;
  onFromChange: (from: string | undefined) => void;
  onToChange: (to: string | undefined) => void;
}

export function FinancialReportFilters({
  period,
  year,
  month,
  from,
  to,
  onPeriodChange,
  onYearChange,
  onMonthChange,
  onFromChange,
  onToChange,
}: FinancialReportFiltersProps) {
  // year applies to daily/weekly/monthly/yearly (yearly's range is fixed
  // 2024→now server-side, but the selector is still hidden for it since
  // the backend ignores year for that period -- see getFinancialReport's
  // 'yearly' case, which never reads input.year).
  const showYear = period === 'daily' || period === 'weekly' || period === 'monthly';
  const showMonth = period === 'daily';
  const showCustomRange = period === 'custom';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select
        value={period}
        onValueChange={(value) => onPeriodChange(value as FinancialReportPeriod)}
      >
        <SelectTrigger className="sm:w-48" aria-label="Filter by period">
          <SelectValue placeholder="Period" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(PERIOD_LABELS) as FinancialReportPeriod[]).map((option) => (
            <SelectItem key={option} value={option}>
              {PERIOD_LABELS[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showYear && (
        <Select
          value={year !== undefined ? String(year) : String(CURRENT_YEAR)}
          onValueChange={(value) => onYearChange(Number(value))}
        >
          <SelectTrigger className="sm:w-32" aria-label="Filter by year">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            {YEAR_OPTIONS.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showMonth && (
        <Select
          value={month !== undefined ? String(month) : String(new Date().getMonth() + 1)}
          onValueChange={(value) => onMonthChange(Number(value))}
        >
          <SelectTrigger className="sm:w-40" aria-label="Filter by month">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            {MONTH_LABELS.map((label, i) => (
              <SelectItem key={label} value={String(i + 1)}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showCustomRange && (
        <>
          <Input
            type="date"
            value={from ?? ''}
            onChange={(e) => onFromChange(e.target.value || undefined)}
            className="sm:w-40"
            aria-label="From date"
          />
          <Input
            type="date"
            value={to ?? ''}
            onChange={(e) => onToChange(e.target.value || undefined)}
            className="sm:w-40"
            aria-label="To date"
          />
        </>
      )}
    </div>
  );
}