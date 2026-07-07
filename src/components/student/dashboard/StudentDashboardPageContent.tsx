// src/components/student/dashboard/StudentDashboardPageContent.tsx
//
// Single owner of useStudentDashboardSummary() for the student dashboard.
// That hook is derived entirely client-side from useMyFees() +
// useMyReceipts() -- no dedicated dashboard endpoint exists or will be
// added (locked architecture decision, Phase 6.2). Reuses StatCard/
// DashboardSection/StatCardSkeleton/CurrencyValue from the admin
// dashboard (all generic, no admin coupling -- same reuse pattern as
// CoachDashboardPageContent).

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardSection } from '@/components/admin/dashboard/DashboardSection';
import { StatCard } from '@/components/admin/dashboard/StatCard';
import { StatCardSkeleton } from '@/components/admin/dashboard/skeletons/StatCardSkeleton';
import { CurrencyValue } from '@/components/admin/dashboard/CurrencyValue';
import { useStudentDashboardSummary } from '@/hooks/useStudentDashboardSummary';
import { RecentReceiptsCard } from './RecentReceiptsCard';

function formatDueDate(iso: string | null): string {
  if (!iso) return 'No dues pending';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function StudentDashboardPageContent() {
  const { summary, isLoading, isError, error, refetchFees, refetchReceipts } =
    useStudentDashboardSummary();

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your dashboard</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your fees and receipts.'}
        </p>
        <Button
          variant="default"
          size="sm"
          onClick={() => {
            void refetchFees();
            void refetchReceipts();
          }}
          className="mt-4"
        >
          <RefreshCw />
          Retry
        </Button>
      </div>
    );
  }

  // ── Loading + loaded states ──────────────────────────────────────────
  return (
    <div className="space-y-6">
      <DashboardSection title="Overview">
        {isLoading || !summary ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Outstanding Balance"
              value={<CurrencyValue amount={String(summary.outstandingBalance)} />}
            />
            <StatCard label="Overdue Fees" value={summary.overdueCount} />
            <StatCard
              label="Next Due Date"
              value={formatDueDate(summary.nextDueDate)}
            />
          </>
        )}
      </DashboardSection>

      <DashboardSection title="Recent Receipts" gridClassName="grid grid-cols-1">
        {isLoading || !summary ? (
          <StatCardSkeleton />
        ) : (
          <RecentReceiptsCard receipts={summary.recentReceipts} />
        )}
      </DashboardSection>
    </div>
  );
}
