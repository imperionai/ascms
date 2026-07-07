// src/components/student/payments/StudentPaymentsPageContent.tsx
//
// Single owner of useMyPaymentHistory() for the student's payment history
// page. That hook is derived from useMyFees() -- not a separate network
// call -- so refetch() here re-triggers the underlying fees query.

'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMyPaymentHistory } from '@/hooks/useMyPaymentHistory';
import { StudentPaymentHistoryTable } from './StudentPaymentHistoryTable';

export function StudentPaymentsPageContent() {
  const { payments, isLoading, isError, error, refetch } = useMyPaymentHistory();

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load your payment history</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching your fee records.'}
        </p>
        <Button variant="default" size="sm" onClick={() => refetch()} className="mt-4">
          <RefreshCw />
          Retry
        </Button>
      </div>
    );
  }

  // ── Loading + loaded states ──────────────────────────────────────────
  return (
    <div className="rounded-lg border border-border bg-card">
      <StudentPaymentHistoryTable payments={payments} isLoading={isLoading} />
    </div>
  );
}
