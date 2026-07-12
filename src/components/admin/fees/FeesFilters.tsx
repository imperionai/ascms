// src/components/admin/fees/FeesFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8b) --
// supplies only what's genuinely Fee-specific: FeeStatus's options and
// the search placeholder. Search/Sport/Batch/Status/Month/Year controls
// themselves live in AdminFilterBar, not duplicated here.
//
// The old studentId-exact-match dropdown is retired from this filter bar
// -- per the approved 8b control list, Fees exposes Search/Sport/Batch/
// Status/Month/Year only, no separate Student selector. studentId remains
// supported end-to-end (validator/service/route/types) for any future
// direct per-student use (e.g. a Student Detail page), just no longer
// surfaced as a filter-bar control here.

'use client';

import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { FeeStatus } from '@/frontend/types/fee';

const STATUS_OPTIONS: AdminFilterBarStatusOption<FeeStatus>[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PAID', label: 'Paid' },
  { value: 'WAIVED', label: 'Waived' },
];

interface FeesFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: FeeStatus | undefined;
  month: number | undefined;
  year: number | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: FeeStatus | undefined) => void;
  onMonthChange: (month: number | undefined) => void;
  onYearChange: (year: number | undefined) => void;
  onReset: () => void;
}

export function FeesFilters({
  search,
  sportId,
  batchId,
  status,
  month,
  year,
  isFiltered,
  onSearchChange,
  onSportChange,
  onBatchChange,
  onStatusChange,
  onMonthChange,
  onYearChange,
  onReset,
}: FeesFiltersProps) {
  return (
    <AdminFilterBar<FeeStatus>
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search by name, username, or student ID…"
      sportId={sportId}
      onSportChange={onSportChange}
      batchId={batchId}
      onBatchChange={onBatchChange}
      status={status}
      onStatusChange={onStatusChange}
      statusOptions={STATUS_OPTIONS}
      month={month}
      onMonthChange={onMonthChange}
      year={year}
      onYearChange={onYearChange}
      onReset={onReset}
      isFiltered={isFiltered}
    />
  );
}