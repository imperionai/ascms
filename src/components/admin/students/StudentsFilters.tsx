// src/components/admin/students/StudentsFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8c) --
// supplies only what's genuinely Student-specific: StudentStatus's
// options and the search placeholder. Search/Sport/Batch/Status controls
// themselves live in AdminFilterBar, not duplicated here.

'use client';

import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { StudentStatus } from '@/frontend/types/student';

const STATUS_OPTIONS: AdminFilterBarStatusOption<StudentStatus>[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

interface StudentsFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: StudentStatus | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: StudentStatus | undefined) => void;
  onReset: () => void;
}

export function StudentsFilters({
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
}: StudentsFiltersProps) {
  return (
    <AdminFilterBar<StudentStatus>
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search by name, username, phone, or student ID…"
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