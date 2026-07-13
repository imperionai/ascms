// src/components/admin/students/StudentsPageContent.tsx
//
// Single owner of useStudents() for the students list page. Filter state
// now lives in the shared useAdminListFilters hook (Phase 8.1 Batch 8c) --
// this component only feeds useStudents() with the resulting filters and
// renders StudentsFilters/StudentsTable/StudentsPagination.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudents } from '@/hooks/useStudents';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { StudentsFilters } from './StudentsFilters';
import { StudentsTable } from './StudentsTable';
import { StudentsPagination } from './StudentsPagination';
import type { StudentStatus } from '@/frontend/types/student';

const DEFAULT_LIMIT = 20;

export function StudentsPageContent() {
  const {
    filters,
    isFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    resetFilters,
  } = useAdminListFilters<StudentStatus>();

  const { data, isPending, isError, error, refetch, isFetching } = useStudents({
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