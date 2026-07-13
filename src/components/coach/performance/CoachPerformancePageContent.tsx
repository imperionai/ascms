// src/components/coach/performance/CoachPerformancePageContent.tsx
//
// Single owner of useCoachPerformance() for the coach's performance
// history page. search/page now come from the shared useAdminListFilters
// hook (Phase 8.1 Batch 8c); studentId remains local state — it's
// Performance's own genuinely different filter (exact student, ownership-
// checked server-side), not part of the shared foundation's fields.
// Reset clears both — the shared search via resetFilters() AND studentId,
// since Reset Filters should restore the whole filter bar, not just the
// AdminFilterBar-owned portion.
//
// RecordPerformanceAction (Batch 7a) sits above the filters, unchanged
// from its original placement.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCoachPerformance } from '@/hooks/useCoachPerformance';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { RecordPerformanceAction } from './RecordPerformanceAction';
import { CoachPerformanceFilters } from './CoachPerformanceFilters';
import { CoachPerformanceTable } from './CoachPerformanceTable';
import { CoachPerformancePagination } from './CoachPerformancePagination';

const DEFAULT_LIMIT = 20;

export function CoachPerformancePageContent() {
  const { filters, setPage, onSearchChange, resetFilters } = useAdminListFilters();
  const [studentId, setStudentId] = useState<number | undefined>(undefined);

  const { data, isPending, isError, error, refetch, isFetching } = useCoachPerformance({
    page: filters.page,
    limit: DEFAULT_LIMIT,
    search: filters.search || undefined,
    studentId,
  });

  // Changing the student filter resets to page 1 — otherwise a user could
  // land on an out-of-range page for the new, smaller filtered result set.
  function handleStudentIdChange(value: number | undefined) {
    setStudentId(value);
    setPage(1);
  }

  function handleReset() {
    setStudentId(undefined);
    resetFilters();
  }

  const isFiltered = filters.search.trim().length > 0 || studentId !== undefined;

  // ── Error state ──────────────────────────────────────────────────────
  // Renders instead of filters/table/pagination entirely, same pattern as
  // StudentsPageContent — the action button still renders above it, since
  // recording a new evaluation doesn't depend on the history list loading.
  if (isError) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <RecordPerformanceAction />
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-foreground">Couldn&apos;t load performance history</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : 'Something went wrong while fetching performance records.'}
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
      </div>
    );
  }

  // ── Loading + loaded states ─────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <RecordPerformanceAction />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <CoachPerformanceFilters
          search={filters.search}
          studentId={studentId}
          onSearchChange={onSearchChange}
          onStudentIdChange={handleStudentIdChange}
        />
        <Button type="button" variant="outline" size="sm" onClick={handleReset}>
          Reset Filters
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">Sorted by most recent evaluation date first.</p>

      <div className="rounded-lg border border-border bg-card">
        <CoachPerformanceTable
          performances={data?.performances ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <CoachPerformancePagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}