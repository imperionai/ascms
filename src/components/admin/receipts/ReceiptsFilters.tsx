// src/components/admin/receipts/ReceiptsFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8b) --
// supplies only what's genuinely Receipt-specific: the underlying
// FeeRecord status options and the search placeholder. Search/Sport/
// Batch/Status/Month/Year controls themselves live in AdminFilterBar,
// not duplicated here.
//
// Status filters on the receipt's underlying FeeRecord.status (Receipt
// itself has no native status column) -- see listReceiptsService.
//
// The old studentId-exact-match dropdown is retired from this filter bar
// -- per the approved 8b control list, Receipts exposes Search/Sport/
// Batch/Status/Month/Year only, no separate Student selector. studentId
// remains supported end-to-end (validator/service/route/types) for any
// future direct per-student use, just no longer surfaced as a
// filter-bar control here.

'use client';

import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { ReceiptFeeRecordStatus } from '@/frontend/types/receipt';

const STATUS_OPTIONS: AdminFilterBarStatusOption<ReceiptFeeRecordStatus>[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PAID', label: 'Paid' },
  { value: 'WAIVED', label: 'Waived' },
];

interface ReceiptsFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: ReceiptFeeRecordStatus | undefined;
  month: number | undefined;
  year: number | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: ReceiptFeeRecordStatus | undefined) => void;
  onMonthChange: (month: number | undefined) => void;
  onYearChange: (year: number | undefined) => void;
  onReset: () => void;
}

export function ReceiptsFilters({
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
}: ReceiptsFiltersProps) {
  return (
    <AdminFilterBar<ReceiptFeeRecordStatus>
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