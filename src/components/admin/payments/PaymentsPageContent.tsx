// src/components/admin/payments/PaymentsPageContent.tsx
//
// Single owner of usePayments() for the payments list page. Holds page/
// method/status/studentId state, composes PaymentsFilters +
// PaymentsTable + PaymentsPagination + RecordOfflinePaymentAction, and
// handles loading/error/retry — structurally identical to
// FeesPageContent, adapted for Payment's three filters (method, status,
// studentId) instead of Fee's four (status, month, year, studentId).

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePayments } from '@/hooks/usePayments';
import { PaymentsFilters } from './PaymentsFilters';
import { PaymentsTable } from './PaymentsTable';
import { PaymentsPagination } from './PaymentsPagination';
import { RecordOfflinePaymentAction } from './RecordOfflinePaymentAction';
import type { PaymentMethod, PaymentStatus } from '@/frontend/types/payment';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — same convention as
// FeesPageContent/CoachesPageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function PaymentsPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [method, setMethod] = useState<PaymentMethod | undefined>(undefined);
  const [status, setStatus] = useState<PaymentStatus | undefined>(undefined);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);

  const { data, isPending, isError, error, refetch, isFetching } = usePayments({
    page,
    limit: DEFAULT_LIMIT,
    method,
    status,
    studentId,
  });

  // Any active filter resets to page 1 — otherwise a user could land on
  // an out-of-range page for the new, smaller filtered result set.
  function resetToFirstPage() {
    setPage(DEFAULT_PAGE);
  }

  function handleMethodChange(value: PaymentMethod | undefined) {
    setMethod(value);
    resetToFirstPage();
  }

  function handleStatusChange(value: PaymentStatus | undefined) {
    setStatus(value);
    resetToFirstPage();
  }

  function handleStudentChange(value: number | undefined) {
    setStudentId(value);
    resetToFirstPage();
  }

  const isFiltered = method !== undefined || status !== undefined || studentId !== undefined;

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load payments</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the payments list.'}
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PaymentsFilters
          method={method}
          status={status}
          studentId={studentId}
          onMethodChange={handleMethodChange}
          onStatusChange={handleStatusChange}
          onStudentChange={handleStudentChange}
        />
        <RecordOfflinePaymentAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <PaymentsTable
          payments={data?.payments ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <PaymentsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}