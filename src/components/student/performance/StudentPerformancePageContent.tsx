// src/components/student/performance/StudentPerformancePageContent.tsx
//
// Single owner of useMyPerformance() for the student's performance
// history page. Unlike StudentFeesPageContent/StudentReceiptsPageContent
// (which have no params at all -- fixed 3-month window), this owns a
// page state and passes it through, because evaluation history has no
// time cap and can genuinely grow past one page over a student's time in
// the club. No filters -- studentId isn't even a valid param on this
// route (the backend always scopes to the caller), so there's nothing to
// filter by.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMyPerformance } from '@/hooks/useMyPerformance';
import { StudentPerformanceTable } from './StudentPerformanceTable';
import { StudentPerformancePagination } from './StudentPerformancePagination';
import { StudentPerformanceChart } from './StudentPerformanceChart';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — same convention as
// StudentsPageContent/CoachPerformancePageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function StudentPerformancePageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);

  const { data, isPending, isError, error, refetch, isFetching } = useMyPerformance({
    page,
    limit: DEFAULT_LIMIT,
  });

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your performance history</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your performance records.'}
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

  // ── Loading + loaded states ──────────────────────────────────────────
  const total = data?.pagination.total;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Sorted by most recent evaluation date first.</p>
        {!isPending && total !== undefined && (
          <p className="text-sm font-medium text-foreground">
            {total} evaluation{total === 1 ? '' : 's'} recorded
          </p>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card">
        <StudentPerformanceTable
          performances={data?.performances ?? []}
          isLoading={isPending}
        />
      </div>

      <StudentPerformancePagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />

      <StudentPerformanceChart />
    </div>
  );
}