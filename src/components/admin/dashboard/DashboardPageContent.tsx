// src/components/admin/dashboard/DashboardPageContent.tsx
//
// Single owner of useDashboardStats() for the entire dashboard page.
// Drives page-level loading/error/retry state and passes data + isLoading
// down as props to all three sections — none of them fetch independently.

'use client';

import { RefreshCw } from 'lucide-react';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { DashboardStatsSections } from './DashboardStatsSections';
import { RevenueChart } from './RevenueChart';
import { TopListsSection } from './TopLists';

export function DashboardPageContent() {
  const { data, isPending, isError, error, refetch, isFetching } = useDashboardStats();

  // ── Error state ──────────────────────────────────────────────────────
  // Renders instead of the sections entirely. This is the only branch
  // that prevents DashboardStatsSections from showing its loading
  // skeleton forever on failure, since it has no fetch/error state of
  // its own anymore — isLoading/data are supplied entirely by this
  // component.
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load dashboard data</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching dashboard statistics.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden="true" />
          {isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    );
  }

  // ── Loading + loaded states ─────────────────────────────────────────
  // Each section already knows how to render its own loading/empty
  // state from isLoading/data — this component just supplies them.
  return (
    <div className="space-y-6">
      <DashboardStatsSections data={data} isLoading={isPending} />

      <RevenueChart
        revenueLast7Days={data?.revenueLast7Days ?? []}
        revenueLast30Days={data?.revenueLast30Days ?? []}
        isLoading={isPending}
      />

      <TopListsSection
        topSportsByStudents={data?.topLists.topSportsByStudents ?? []}
        topCoachesByStudents={data?.topLists.topCoachesByStudents ?? []}
        topBatchesByOccupancy={data?.topLists.topBatchesByOccupancy ?? []}
        topStudentsByPendingDues={data?.topLists.topStudentsByPendingDues ?? []}
        isLoading={isPending}
      />
    </div>
  );
}