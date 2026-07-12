// src/components/admin/receipts/ReceiptsPageContent.tsx
//
// Single owner of useReceipts() for the receipts list page. Filter state
// now lives in the shared useAdminListFilters hook (Phase 8.1 Batch 8b) --
// this component only feeds useReceipts() with the resulting filters and
// renders ReceiptsFilters/ReceiptsTable/ReceiptsPagination.
//
// No action area — Receipt has no admin mutation route (createReceiptService
// is invoked internally by payment.service.ts, not from a dedicated admin
// endpoint) — unchanged from before this batch.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReceipts } from '@/hooks/useReceipts';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { ReceiptsFilters } from './ReceiptsFilters';
import { ReceiptsTable } from './ReceiptsTable';
import { ReceiptsPagination } from './ReceiptsPagination';
import type { ReceiptFeeRecordStatus } from '@/frontend/types/receipt';

const DEFAULT_LIMIT = 20;

export function ReceiptsPageContent() {
  const {
    filters,
    isFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    onMonthChange,
    onYearChange,
    resetFilters,
  } = useAdminListFilters<ReceiptFeeRecordStatus>();

  const { data, isPending, isError, error, refetch, isFetching } = useReceipts({
    page: filters.page,
    limit: DEFAULT_LIMIT,
    search: filters.search || undefined,
    sportId: filters.sportId,
    batchId: filters.batchId,
    status: filters.status,
    month: filters.month,
    year: filters.year,
  });

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load receipts</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the receipts list.'}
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
      <ReceiptsFilters
        search={filters.search}
        sportId={filters.sportId}
        batchId={filters.batchId}
        status={filters.status}
        month={filters.month}
        year={filters.year}
        isFiltered={isFiltered}
        onSearchChange={onSearchChange}
        onSportChange={onSportChange}
        onBatchChange={onBatchChange}
        onStatusChange={onStatusChange}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
        onReset={resetFilters}
      />

      <div className="rounded-lg border border-border bg-card">
        <ReceiptsTable
          receipts={data?.receipts ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <ReceiptsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}