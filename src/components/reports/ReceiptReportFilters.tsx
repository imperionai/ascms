// src/components/reports/ReceiptReportFilters.tsx
//
// Filter bar for the Receipt Report: type selector plus a date range.
// Unlike StudentReportFilters, the date range here is always shown -- all
// three type values feed from/to into the same toDateRange() call in
// getReceiptReport (defaulting to Jan 1 of current year -> now when
// omitted), rather than the range only applying to one specific type.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { ReceiptReportType } from '@/frontend/types/report';

const TYPE_LABELS: Record<ReceiptReportType, string> = {
  summary: 'Summary',
  pdf_stats: 'PDF Stats',
  whatsapp_stats: 'WhatsApp Stats',
};

interface ReceiptReportFiltersProps {
  type: ReceiptReportType;
  from: string | undefined;
  to: string | undefined;
  onTypeChange: (type: ReceiptReportType) => void;
  onFromChange: (from: string | undefined) => void;
  onToChange: (to: string | undefined) => void;
}

export function ReceiptReportFilters({
  type,
  from,
  to,
  onTypeChange,
  onFromChange,
  onToChange,
}: ReceiptReportFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select value={type} onValueChange={(value) => onTypeChange(value as ReceiptReportType)}>
        <SelectTrigger className="sm:w-44" aria-label="Filter by report type">
          <SelectValue placeholder="Report type" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(TYPE_LABELS) as ReceiptReportType[]).map((option) => (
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
    </div>
  );
}