// src/components/reports/PaymentReportFilters.tsx
//
// Filter bar for the Payment Report: type selector, always-visible date
// range (from/to feed the summary's toDateRange regardless of type -- see
// getPaymentReport), plus a conditional year selector shown only for
// 'revenue_trend' and 'monthly_comparison' (year only affects the trend
// array; the summary aggregate ignores it entirely).

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { PaymentReportType } from '@/frontend/types/report';

const TYPE_LABELS: Record<PaymentReportType, string> = {
  mode_summary: 'Mode Summary',
  revenue_trend: 'Revenue Trend',
  monthly_comparison: 'Monthly Comparison',
};

const CURRENT_YEAR = new Date().getFullYear();
/** paymentReportSchema: year min 2024, same constraint as financialReportSchema. */
const MIN_YEAR = 2024;
const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - MIN_YEAR + 1 },
  (_, i) => CURRENT_YEAR - i,
);

interface PaymentReportFiltersProps {
  type: PaymentReportType;
  from: string | undefined;
  to: string | undefined;
  year: number | undefined;
  onTypeChange: (type: PaymentReportType) => void;
  onFromChange: (from: string | undefined) => void;
  onToChange: (to: string | undefined) => void;
  onYearChange: (year: number | undefined) => void;
}

export function PaymentReportFilters({
  type,
  from,
  to,
  year,
  onTypeChange,
  onFromChange,
  onToChange,
  onYearChange,
}: PaymentReportFiltersProps) {
  // year only affects the trend array (revenue_trend/monthly_comparison) --
  // mode_summary's summary aggregate is date-range driven, not year-driven.
  const showYear = type === 'revenue_trend' || type === 'monthly_comparison';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select value={type} onValueChange={(value) => onTypeChange(value as PaymentReportType)}>
        <SelectTrigger className="sm:w-48" aria-label="Filter by report type">
          <SelectValue placeholder="Report type" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(TYPE_LABELS) as PaymentReportType[]).map((option) => (
            <SelectItem key={option} value={option}>
              {TYPE_LABELS[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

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
    </div>
  );
}