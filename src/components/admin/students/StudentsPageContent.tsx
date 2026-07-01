// src/components/admin/students/StudentsPageContent.tsx
//
// Single owner of useStudents() for the students list page. Holds page/
// status/search state, composes StudentsFilters + StudentsTable +
// StudentsPagination, and handles loading/error/retry — same structure as
// DashboardPageContent (Phase 5.2).

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudents } from '@/hooks/useStudents';
import { StudentsFilters } from './StudentsFilters';
import { StudentsTable } from './StudentsTable';
import { StudentsPagination } from './StudentsPagination';
import type { StudentStatus } from '@/frontend/types/student';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — kept explicit here
// rather than omitted, so the frontend's assumption about the backend
// default is visible and won't silently drift if that schema ever changes.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function StudentsPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [status, setStatus] = useState<StudentStatus | undefined>(undefined);
  const [search, setSearch] = useState('');

  const { data, isPending, isError, error, refetch, isFetching } = useStudents({
    page,
    limit: DEFAULT_LIMIT,
    status,
    search: search || undefined,
  });

  // Any active filter/search resets to page 1 — otherwise a user could land
  // on an out-of-range page for the new, smaller filtered result set.
  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(DEFAULT_PAGE);
  }

  function handleStatusChange(value: StudentStatus | undefined) {
    setStatus(value);
    setPage(DEFAULT_PAGE);
  }

  const isFiltered = search.trim().length > 0 || status !== undefined;

  // ── Error state ──────────────────────────────────────────────────────
  // Renders instead of filters/table/pagination entirely, same pattern as
  // DashboardPageContent — StudentsTable/StudentsPagination have no fetch/
  // error state of their own, isLoading/data are supplied entirely by this
  // component.
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load students</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the student list.'}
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
      <StudentsFilters
        search={search}
        status={status}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
      />

      <div className="rounded-lg border border-border bg-card">
        <StudentsTable
          students={data?.students ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <StudentsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}