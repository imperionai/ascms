// src/components/admin/coaches/CoachDetailPageContent.tsx
//
// Single owner of useCoach(id) for the coach detail page. Mirrors
// StudentDetailPageContent exactly -- distinguishes a 404 (coach not
// found / bad id) from other failures via parseApiError()'s status field.
// "Back to Coaches" stays mounted across loading/error/loaded states so
// the page chrome doesn't shift -- only the content below it swaps.
//
// Layout: CoachProfileCard + CoachBatchesCard side-by-side on large
// screens, stacked below -- matches StudentDetailPageContent's grid
// exactly, per Phase 5.4 approval (decision 2).

'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/frontend/utils/cn';
import { parseApiError } from '@/frontend/utils/errors';
import { useCoach } from '@/hooks/useCoach';
import { CoachProfileCard } from './CoachProfileCard';
import { CoachBatchesCard } from './CoachBatchesCard';
import { EditCoachAction } from './EditCoachAction';
import { CoachStatusAction } from './CoachStatusAction';
import { ResetCoachPasswordAction } from './ResetCoachPasswordAction';
import { CoachDetailSkeleton } from './skeletons/CoachDetailSkeleton';

interface CoachDetailPageContentProps {
  coachId: number;
}

export function CoachDetailPageContent({ coachId }: CoachDetailPageContentProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useCoach(coachId);

  const backLink = (
    <Link href="/coaches" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
      <ArrowLeft /> Back to Coaches
    </Link>
  );

  // ── Loading ──────────────────────────────────────────────────────────
  if (isPending) {
    return (
      <div className="space-y-4">
        {backLink}
        <CoachDetailSkeleton />
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (isError) {
    const { message, status } = parseApiError(error);

    // getCoachService throws Errors.NOT_FOUND('Coach') when the id doesn't
    // resolve to a real coach -- distinct empty-state copy rather than the
    // generic retry panel, since retrying won't help here.
    if (status === 404) {
      return (
        <div className="space-y-4">
          {backLink}
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">Coach not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This coach may have been removed, or the link is incorrect.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-foreground">Couldn&apos;t load this coach</p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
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

  // ── Loaded ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {backLink}

      <div className="flex flex-wrap items-center gap-2">
        <EditCoachAction coach={data} />
        <CoachStatusAction coachId={data.id} status={data.user.status} />
        <ResetCoachPasswordAction coachId={data.id} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CoachProfileCard coach={data} />
        <CoachBatchesCard coach={data} />
      </div>
    </div>
  );
}
