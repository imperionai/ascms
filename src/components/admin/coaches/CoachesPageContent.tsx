// src/components/admin/coaches/CoachesPageContent.tsx
//
// Single owner of useCoaches() for the coaches list page. Filter state
// now lives in the shared useAdminListFilters hook (Phase 8.1 Batch 8c) --
// this component only feeds useCoaches() with the resulting filters and
// renders CoachesFilters/CoachesTable/CoachesPagination/CreateCoachAction.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCoaches } from '@/hooks/useCoaches';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { CoachesFilters } from './CoachesFilters';
import { CoachesTable } from './CoachesTable';
import { CoachesPagination } from './CoachesPagination';
import { CreateCoachAction } from './CreateCoachAction';
import type { CoachStatus } from '@/frontend/types/coach';

const DEFAULT_LIMIT = 20;

export function CoachesPageContent() {
  const {
    filters,
    isFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    resetFilters,
  } = useAdminListFilters<CoachStatus>();

  const { data, isPending, isError, error, refetch, isFetching } = useCoaches({
    page: filters.page,
    limit: DEFAULT_LIMIT,
    search: filters.search || undefined,
    sportId: filters.sportId,
    batchId: filters.batchId,
    status: filters.status,
  });

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load coaches</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the coach list.'}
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
        <CoachesFilters
          search={filters.search}
          sportId={filters.sportId}
          batchId={filters.batchId}
          status={filters.status}
          isFiltered={isFiltered}
          onSearchChange={onSearchChange}
          onSportChange={onSportChange}
          onBatchChange={onBatchChange}
          onStatusChange={onStatusChange}
          onReset={resetFilters}
        />
        <CreateCoachAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <CoachesTable
          coaches={data?.coaches ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <CoachesPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}