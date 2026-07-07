// src/components/student/receipts/StudentReceiptsPageContent.tsx
//
// Single owner of useMyReceipts() for the student's receipt list page.
// Same structure as StudentFeesPageContent/CoachStudentsPageContent.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMyReceipts } from '@/hooks/useMyReceipts';
import { StudentReceiptsTable } from './StudentReceiptsTable';

export function StudentReceiptsPageContent() {
  const { data, isPending, isError, error, refetch, isFetching } = useMyReceipts();

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your receipts</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your receipts.'}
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
  return (
    <div className="rounded-lg border border-border bg-card">
      <StudentReceiptsTable receipts={data?.receipts ?? []} isLoading={isPending} />
    </div>
  );
}
