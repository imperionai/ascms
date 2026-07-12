// src/components/admin/fees/FeesPageContent.tsx
//
// Single owner of useFees() for the fees list page. Filter state now
// lives in the shared useAdminListFilters hook (Phase 8.1 Batch 8b) --
// this component only feeds useFees() with the resulting filters and
// renders FeesFilters/FeesTable/FeesPagination/GenerateFeesAction.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFees } from '@/hooks/useFees';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { FeesFilters } from './FeesFilters';
import { FeesTable } from './FeesTable';
import { FeesPagination } from './FeesPagination';
import { GenerateFeesAction } from './GenerateFeesAction';
import type { FeeStatus } from '@/frontend/types/fee';

const DEFAULT_LIMIT = 20;

export function FeesPageContent() {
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
  } = useAdminListFilters<FeeStatus>();

  const { data, isPending, isError, error, refetch, isFetching } = useFees({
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
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load fee records</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the fee list.'}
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
        <FeesFilters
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
        <GenerateFeesAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <FeesTable
          fees={data?.fees ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <FeesPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}