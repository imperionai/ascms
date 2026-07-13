// src/components/admin/coaches/CoachesFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8c) --
// supplies only what's genuinely Coach-specific: CoachStatus's options
// and the search placeholder. Search/Sport/Batch/Status controls
// themselves live in AdminFilterBar, not duplicated here.

'use client';

import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { CoachStatus } from '@/frontend/types/coach';

const STATUS_OPTIONS: AdminFilterBarStatusOption<CoachStatus>[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

interface CoachesFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: CoachStatus | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: CoachStatus | undefined) => void;
  onReset: () => void;
}

export function CoachesFilters({
  search,
  sportId,
  batchId,
  status,
  isFiltered,
  onSearchChange,
  onSportChange,
  onBatchChange,
  onStatusChange,
  onReset,
}: CoachesFiltersProps) {
  return (
    <AdminFilterBar<CoachStatus>
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search by name, username, phone, or coach ID…"
      sportId={sportId}
      onSportChange={onSportChange}
      batchId={batchId}
      onBatchChange={onBatchChange}
      status={status}
      onStatusChange={onStatusChange}
      statusOptions={STATUS_OPTIONS}
      onReset={onReset}
      isFiltered={isFiltered}
    />
  );
}