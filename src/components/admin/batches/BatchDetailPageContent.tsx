// src/components/admin/batches/BatchDetailPageContent.tsx
//
// Single owner of useBatch(id) for the batch detail page. Mirrors
// CoachDetailPageContent exactly -- distinguishes a 404 (batch not found /
// bad id) from other failures via parseApiError()'s status field. "Back to
// Batches" stays mounted across loading/error/loaded states so the page
// chrome doesn't shift -- only the content below it swaps.
//
// Layout: BatchProfileCard + BatchEnrolledStudentsCard side-by-side on
// large screens, stacked below -- matches CoachDetailPageContent's grid
// exactly. Action row (EditBatchAction, BatchStatusAction) sits above the
// grid, same position as Coach's EditCoachAction/CoachStatusAction row --
// no ResetPassword equivalent, since a batch has no login/credentials.

'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/frontend/utils/cn';
import { parseApiError } from '@/frontend/utils/errors';
import { useBatch } from '@/hooks/useBatch';
import { BatchProfileCard } from './BatchProfileCard';
import { BatchEnrolledStudentsCard } from './BatchEnrolledStudentsCard';
import { EditBatchAction } from './EditBatchAction';
import { BatchStatusAction } from './BatchStatusAction';
import { BatchDetailSkeleton } from './skeletons/BatchDetailSkeleton';

interface BatchDetailPageContentProps {
  batchId: number;
}

export function BatchDetailPageContent({ batchId }: BatchDetailPageContentProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useBatch(batchId);

  const backLink = (
    <Link href="/batches" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
      <ArrowLeft /> Back to Batches
    </Link>
  );

  // ── Loading ──────────────────────────────────────────────────────────
  if (isPending) {
    return (
      <div className="space-y-4">
        {backLink}
        <BatchDetailSkeleton />
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (isError) {
    const { message, status } = parseApiError(error);

    // getBatchService throws Errors.NOT_FOUND('Batch') when the id doesn't
    // resolve to a real batch -- distinct empty-state copy rather than the
    // generic retry panel, since retrying won't help here.
    if (status === 404) {
      return (
        <div className="space-y-4">
          {backLink}
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">Batch not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This batch may have been removed, or the link is incorrect.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-foreground">Couldn&apos;t load this batch</p>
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
        <EditBatchAction batch={data} />
        <BatchStatusAction batchId={data.id} isActive={data.isActive} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BatchProfileCard batch={data} />
        <BatchEnrolledStudentsCard batch={data} />
      </div>
    </div>
  );
}