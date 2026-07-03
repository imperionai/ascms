// src/components/admin/fees/FeesPageContent.tsx
//
// Single owner of useFees() for the fees list page. Holds page/status/
// month/year/studentId state, composes FeesFilters + FeesTable +
// FeesPagination + GenerateFeesAction, and handles loading/error/retry —
// same structure as CoachesPageContent.
//
// Four independent filters (vs. Coach's two: search + status) share one
// resetToFirstPage helper instead of repeating the "set filter, reset
// page" pair four times — behavior is identical to Coach's per-filter
// reset pattern, just de-duplicated.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFees } from '@/hooks/useFees';
import { FeesFilters } from './FeesFilters';
import { FeesTable } from './FeesTable';
import { FeesPagination } from './FeesPagination';
import { GenerateFeesAction } from './GenerateFeesAction';
import type { FeeStatus } from '@/frontend/types/fee';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — same convention as
// CoachesPageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function FeesPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [status, setStatus] = useState<FeeStatus | undefined>(undefined);
  const [month, setMonth] = useState<number | undefined>(undefined);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);

  const { data, isPending, isError, error, refetch, isFetching } = useFees({
    page,
    limit: DEFAULT_LIMIT,
    status,
    month,
    year,
    studentId,
  });

  // Any active filter resets to page 1 — otherwise a user could land on
  // an out-of-range page for the new, smaller filtered result set.
  function resetToFirstPage() {
    setPage(DEFAULT_PAGE);
  }

  function handleStatusChange(value: FeeStatus | undefined) {
    setStatus(value);
    resetToFirstPage();
  }

  function handleMonthChange(value: number | undefined) {
    setMonth(value);
    resetToFirstPage();
  }

  function handleYearChange(value: number | undefined) {
    setYear(value);
    resetToFirstPage();
  }

  function handleStudentChange(value: number | undefined) {
    setStudentId(value);
    resetToFirstPage();
  }

  const isFiltered =
    status !== undefined || month !== undefined || year !== undefined || studentId !== undefined;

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
          status={status}
          month={month}
          year={year}
          studentId={studentId}
          onStatusChange={handleStatusChange}
          onMonthChange={handleMonthChange}
          onYearChange={handleYearChange}
          onStudentChange={handleStudentChange}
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