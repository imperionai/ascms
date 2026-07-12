// src/components/admin/payments/PaymentsPageContent.tsx
//
// Single owner of usePayments() for the payments list page. Search/Sport/
// Batch/Status/pagination state lives in the shared useAdminListFilters
// hook (Phase 8.1 Batch 8b); method is Payment-specific and tracked
// locally here alongside it, since it isn't one of the shared
// foundation's supported controls.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePayments } from '@/hooks/usePayments';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { PaymentsFilters } from './PaymentsFilters';
import { PaymentsTable } from './PaymentsTable';
import { PaymentsPagination } from './PaymentsPagination';
import { RecordOfflinePaymentAction } from './RecordOfflinePaymentAction';
import type { PaymentMethod, PaymentStatus } from '@/frontend/types/payment';

const DEFAULT_LIMIT = 20;

export function PaymentsPageContent() {
  const {
    filters,
    isFiltered: isSharedFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    resetFilters,
  } = useAdminListFilters<PaymentStatus>();

  const [method, setMethod] = useState<PaymentMethod | undefined>(undefined);

  function handleMethodChange(value: PaymentMethod | undefined) {
    setMethod(value);
    setPage(1);
  }

  function handleReset() {
    setMethod(undefined);
    resetFilters();
  }

  const isFiltered = isSharedFiltered || method !== undefined;

  const { data, isPending, isError, error, refetch, isFetching } = usePayments({
    page: filters.page,
    limit: DEFAULT_LIMIT,
    search: filters.search || undefined,
    sportId: filters.sportId,
    batchId: filters.batchId,
    status: filters.status,
    method,
  });

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load payments</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the payments list.'}
        </p>
        <Button
          variant="default"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="mt-4"
        >
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          {isFetching ? 'Retrying…' : 'Retry'}
        </Button>
      </div>
    );
  }

  // ── Loading + loaded states ─────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PaymentsFilters
          search={filters.search}
          sportId={filters.sportId}
          batchId={filters.batchId}
          method={method}
          status={filters.status}
          isFiltered={isFiltered}
          onSearchChange={onSearchChange}
          onSportChange={onSportChange}
          onBatchChange={onBatchChange}
          onMethodChange={handleMethodChange}
          onStatusChange={onStatusChange}
          onReset={handleReset}
        />
        <RecordOfflinePaymentAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <PaymentsTable
          payments={data?.payments ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <PaymentsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}