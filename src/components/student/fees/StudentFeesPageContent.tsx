// src/components/student/fees/StudentFeesPageContent.tsx
//
// Single owner of useMyFees() for the student's fee list page. No
// filters, search, or pagination -- the backend endpoint takes no params
// and always returns the fixed 3-month window. Handles loading/error/
// retry -- same structure as CoachStudentsPageContent.
//
// onPayClick is a no-op placeholder in this batch -- Batch 5 (Razorpay
// actions) replaces it with the real create-order -> checkout -> verify
// flow, wired via useCreatePaymentOrder/useVerifyPayment.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMyFees } from '@/hooks/useMyFees';
import { StudentFeesTable } from './StudentFeesTable';

export function StudentFeesPageContent() {
  const { data, isPending, isError, error, refetch, isFetching } = useMyFees();

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your fees</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your fee records.'}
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
      <StudentFeesTable
        fees={data?.fees ?? []}
        isLoading={isPending}
        // TODO(Batch 5): replace with the real Razorpay create-order ->
        // checkout -> verify flow via useCreatePaymentOrder/useVerifyPayment.
        onPayClick={() => {}}
      />
    </div>
  );
}
