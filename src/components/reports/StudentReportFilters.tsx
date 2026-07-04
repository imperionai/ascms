// src/components/reports/StudentReportFilters.tsx
//
// Filter bar for the Student Report: type selector, plus a conditional
// date range that only applies to type === 'new_registrations' -- per
// studentReportSchema and getStudentReport's implementation, `from`/`to`
// are read only for that type; 'active', 'inactive', and 'pending_fees'
// ignore them entirely. The date inputs are hidden for the other three
// types rather than shown-but-inert, to avoid implying they'd have an
// effect when they wouldn't.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { StudentReportType } from '@/frontend/types/report';

const TYPE_LABELS: Record<StudentReportType, string> = {
  active: 'Active Students',
  inactive: 'Inactive Students',
  new_registrations: 'New Registrations',
  pending_fees: 'Pending Fees',
};

interface StudentReportFiltersProps {
  type: StudentReportType;
  from: string | undefined;
  to: string | undefined;
  onTypeChange: (type: StudentReportType) => void;
  onFromChange: (from: string | undefined) => void;
  onToChange: (to: string | undefined) => void;
}

export function StudentReportFilters({
  type,
  from,
  to,
  onTypeChange,
  onFromChange,
  onToChange,
}: StudentReportFiltersProps) {
  const showDateRange = type === 'new_registrations';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select value={type} onValueChange={(value) => onTypeChange(value as StudentReportType)}>
        <SelectTrigger className="sm:w-48" aria-label="Filter by report type">
          <SelectValue placeholder="Report type" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(TYPE_LABELS) as StudentReportType[]).map((option) => (
            <SelectItem key={option} value={option}>
              {TYPE_LABELS[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showDateRange && (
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