// src/components/admin/payments/PaymentsFilters.tsx
//
// Thin wrapper over the shared AdminFilterBar (Phase 8.1 Batch 8b) for
// Search/Sport/Batch/Status, plus a Payment-specific Method select
// composed alongside it -- Method (ONLINE/OFFLINE) isn't one of the
// shared foundation's supported controls, so it's rendered here directly.
// AdminFilterBar is rendered WITHOUT its own Reset button (onReset/
// isFiltered omitted from it) -- a single combined Reset button lives
// here instead, after Method, so there's only one Reset control on the
// page, clearing both the shared filters and method together.
//
// The old studentId-exact-match dropdown is retired from this filter bar
// -- per the approved 8b control list, Payments exposes Search/Sport/
// Batch/Status (plus Method) only, no separate Student selector.
// studentId remains supported end-to-end (validator/service/route/types)
// for any future direct per-student use, just no longer surfaced as a
// filter-bar control here.

'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminFilterBar, type AdminFilterBarStatusOption } from '@/components/admin/shared/AdminFilterBar';
import type { PaymentMethod, PaymentStatus } from '@/frontend/types/payment';

/** Sentinel for "no filter" -- Select can't carry an undefined value. */
const ALL_METHODS = 'ALL' as const;

const STATUS_OPTIONS: AdminFilterBarStatusOption<PaymentStatus>[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REFUNDED', label: 'Refunded' },
];

interface PaymentsFiltersProps {
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  method: PaymentMethod | undefined;
  status: PaymentStatus | undefined;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onMethodChange: (method: PaymentMethod | undefined) => void;
  onStatusChange: (status: PaymentStatus | undefined) => void;
  onReset: () => void;
}

export function PaymentsFilters({
  search,
  sportId,
  batchId,
  method,
  status,
  isFiltered,
  onSearchChange,
  onSportChange,
  onBatchChange,
  onMethodChange,
  onStatusChange,
  onReset,
}: PaymentsFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <AdminFilterBar<PaymentStatus>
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
      />

      <Select
        value={method ?? ALL_METHODS}
        onValueChange={(value) =>
          onMethodChange(value && value !== ALL_METHODS ? (value as PaymentMethod) : undefined)
        }
      >
        <SelectTrigger className="sm:w-36" aria-label="Filter by method">
          <SelectValue placeholder="All methods" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_METHODS}>All methods</SelectItem>
          <SelectItem value="ONLINE">Online</SelectItem>
          <SelectItem value="OFFLINE">Offline</SelectItem>
        </SelectContent>
      </Select>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onReset}
        disabled={!isFiltered}
      >
        <X /> Reset Filters
      </Button>
    </div>
  );
}