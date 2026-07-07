// src/components/coach/dashboard/CoachDashboardPageContent.tsx
//
// Single owner of useCoachStudents() for the coach dashboard. Reuses
// StatCard/DashboardSection/StatCardSkeleton (all generic, no admin
// coupling -- verified from source) for the four approved statistics.
// No new backend call: dashboard stats are derived entirely client-side
// via computeCoachDashboardStats over the same student list already used
// by the My Students page.

'use client';

import { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardSection } from '@/components/admin/dashboard/DashboardSection';
import { StatCard } from '@/components/admin/dashboard/StatCard';
import { StatCardSkeleton } from '@/components/admin/dashboard/skeletons/StatCardSkeleton';
import { useCoachStudents } from '@/hooks/useCoachStudents';
import { computeCoachDashboardStats } from '@/frontend/utils/coachDashboardStats';
import { StudentsPerBatchCard } from './StudentsPerBatchCard';

export function CoachDashboardPageContent() {
  const { data, isPending, isError, error, refetch, isFetching } = useCoachStudents();

  const stats = useMemo(
    () => computeCoachDashboardStats(data?.students ?? []),
    [data]
  );

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your dashboard</p>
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
    <div className="space-y-6">
      <DashboardSection title="Overview">
        {isPending ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard label="Total Students" value={stats.totalStudents} />
            <StatCard label="Assigned Batches" value={stats.totalBatches} />
            <StatCard label="Sports" value={stats.totalSports} />
          </>
        )}
      </DashboardSection>

      <DashboardSection title="Students Per Batch" gridClassName="grid grid-cols-1">
        {isPending ? <StatCardSkeleton /> : <StudentsPerBatchCard entries={stats.studentsPerBatch} />}
      </DashboardSection>
    </div>
  );
}