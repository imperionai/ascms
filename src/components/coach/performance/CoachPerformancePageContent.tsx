// src/components/coach/performance/CoachPerformancePageContent.tsx
//
// Single owner of useCoachPerformance() for the coach's performance
// history page. Holds page/studentId state, composes
// CoachPerformanceFilters + CoachPerformanceTable + CoachPerformancePagination,
// and handles loading/error/retry — same structure as StudentsPageContent.
// RecordPerformanceAction (Batch 7a) sits above the filters, unchanged
// from its original placement.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCoachPerformance } from '@/hooks/useCoachPerformance';
import { RecordPerformanceAction } from './RecordPerformanceAction';
import { CoachPerformanceFilters } from './CoachPerformanceFilters';
import { CoachPerformanceTable } from './CoachPerformanceTable';
import { CoachPerformancePagination } from './CoachPerformancePagination';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — same convention as
// StudentsPageContent's DEFAULT_PAGE/DEFAULT_LIMIT constants.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function CoachPerformancePageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);

  const { data, isPending, isError, error, refetch, isFetching } = useCoachPerformance({
    page,
    limit: DEFAULT_LIMIT,
    studentId,
  });

  // Changing the student filter resets to page 1 — otherwise a user could
  // land on an out-of-range page for the new, smaller filtered result set.
  function handleStudentIdChange(value: number | undefined) {
    setStudentId(value);
    setPage(DEFAULT_PAGE);
  }

  const isFiltered = studentId !== undefined;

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

      <CoachPerformanceFilters
        studentId={studentId}
        onStudentIdChange={handleStudentIdChange}
      />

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