// src/components/admin/coaches/CoachesPageContent.tsx
//
// Single owner of useCoaches() for the coaches list page. Holds page/
// status/search state, composes CoachesFilters + CoachesTable +
// CoachesPagination, and handles loading/error/retry -- same structure as
// StudentsPageContent.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCoaches } from '@/hooks/useCoaches';
import { CoachesFilters } from './CoachesFilters';
import { CoachesTable } from './CoachesTable';
import { CoachesPagination } from './CoachesPagination';
import { CreateCoachAction } from './CreateCoachAction';
import type { CoachStatus } from '@/frontend/types/coach';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) -- same convention as
// StudentsPageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function CoachesPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [status, setStatus] = useState<CoachStatus | undefined>(undefined);
  const [search, setSearch] = useState('');

  const { data, isPending, isError, error, refetch, isFetching } = useCoaches({
    page,
    limit: DEFAULT_LIMIT,
    status,
    search: search || undefined,
  });

  // Any active filter/search resets to page 1 -- otherwise a user could
  // land on an out-of-range page for the new, smaller filtered result set.
  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(DEFAULT_PAGE);
  }

  function handleStatusChange(value: CoachStatus | undefined) {
    setStatus(value);
    setPage(DEFAULT_PAGE);
  }

  const isFiltered = search.trim().length > 0 || status !== undefined;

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
          search={search}
          status={status}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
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
