// src/components/coach/students/CoachStudentsPageContent.tsx
//
// Single owner of useCoachStudents() for the coach's student list page.
// No filters, search, or pagination -- the backend endpoint takes no
// params and returns the coach's full assigned-student list in one call.
// Handles loading/error/retry -- same structure as CoachesPageContent,
// minus everything that doesn't apply to a single unparameterized query.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCoachStudents } from '@/hooks/useCoachStudents';
import { CoachStudentsTable } from './CoachStudentsTable';

export function CoachStudentsPageContent() {
  const { data, isPending, isError, error, refetch, isFetching } = useCoachStudents();

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your students</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your student list.'}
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
    <div className="rounded-lg border border-border bg-card">
      <CoachStudentsTable students={data?.students ?? []} isLoading={isPending} />
    </div>
  );
}