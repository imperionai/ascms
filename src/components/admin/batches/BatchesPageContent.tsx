// src/components/admin/batches/BatchesPageContent.tsx
//
// Single owner of useBatches() for the batches list page. Holds page/
// isActive/sportId/search state, composes BatchesFilters + BatchesTable +
// BatchesPagination, and handles loading/error/retry -- same structure as
// CoachesPageContent, extended with a sportId filter (Batch has no direct
// equivalent to Coach's 3-state status, so isActive is 'true'|'false'|
// undefined here rather than an enum).

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBatches } from '@/hooks/useBatches';
import { BatchesFilters } from './BatchesFilters';
import { BatchesTable } from './BatchesTable';
import { BatchesPagination } from './BatchesPagination';
import { CreateBatchAction } from './CreateBatchAction';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) -- same convention as
// CoachesPageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function BatchesPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [isActive, setIsActive] = useState<'true' | 'false' | undefined>(undefined);
  const [sportId, setSportId] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState('');

  const { data, isPending, isError, error, refetch, isFetching } = useBatches({
    page,
    limit: DEFAULT_LIMIT,
    isActive,
    sportId,
    search: search || undefined,
  });

  // Any active filter/search resets to page 1 -- otherwise a user could
  // land on an out-of-range page for the new, smaller filtered result set.
  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(DEFAULT_PAGE);
  }

  function handleStatusChange(value: 'true' | 'false' | undefined) {
    setIsActive(value);
    setPage(DEFAULT_PAGE);
  }

  function handleSportChange(value: number | undefined) {
    setSportId(value);
    setPage(DEFAULT_PAGE);
  }

  const isFiltered = search.trim().length > 0 || isActive !== undefined || sportId !== undefined;

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load batches</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the batch list.'}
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
        <BatchesFilters
          search={search}
          isActive={isActive}
          sportId={sportId}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onSportChange={handleSportChange}
        />
        <CreateBatchAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <BatchesTable
          batches={data?.batches ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <BatchesPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}