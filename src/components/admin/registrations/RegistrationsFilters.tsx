// src/components/admin/registrations/RegistrationsFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8c) --
// supplies only what's genuinely Registration-specific:
// RegistrationStatus's options and the search placeholder. Search/Sport/
// Batch/Status controls themselves live in AdminFilterBar, not
// duplicated here. Previously this component had Status only -- Search,
// Sport, and Batch are new capabilities added in this batch.

'use client';

import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { RegistrationStatus } from '@/frontend/types/registration';

const STATUS_OPTIONS: AdminFilterBarStatusOption<RegistrationStatus>[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

interface RegistrationsFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: RegistrationStatus | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: RegistrationStatus | undefined) => void;
  onReset: () => void;
}

export function RegistrationsFilters({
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
}: RegistrationsFiltersProps) {
  return (
    <AdminFilterBar<RegistrationStatus>
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search by name or username…"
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