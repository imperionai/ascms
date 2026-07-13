// src/components/reports/StudentReportFilters.tsx
//
// Filter bar for the Student Report: type selector + conditional date
// range (both report-specific, unchanged) composed alongside the shared
// AdminFilterBar (Phase 8.1 Batch 8c) for Search/Sport/Batch.
// AdminFilterBar is rendered WITHOUT its own Status control (no
// onStatusChange/statusOptions passed) -- Student Report has no generic
// status filter; its `type` selector already serves an analogous "which
// slice of students" role and stays local, same treatment as Payments'
// Method field. AdminFilterBar is also rendered without its own Reset
// button -- a single combined Reset button lives in StudentReportView,
// since resetting here should also restore `type` to its default, which
// isn't part of AdminFilterBar's domain.

'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { AdminFilterBar } from '@/components/admin/shared/AdminFilterBar';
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
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  onTypeChange: (type: StudentReportType) => void;
  onFromChange: (from: string | undefined) => void;
  onToChange: (to: string | undefined) => void;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
}

export function StudentReportFilters({
  type,
  from,
  to,
  search,
  sportId,
  batchId,
  onTypeChange,
  onFromChange,
  onToChange,
  onSearchChange,
  onSportChange,
  onBatchChange,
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

      <AdminFilterBar
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search by name, username, phone, or student ID…"
        sportId={sportId}
        onSportChange={onSportChange}
        batchId={batchId}
        onBatchChange={onBatchChange}
      />
    </div>
  );
}