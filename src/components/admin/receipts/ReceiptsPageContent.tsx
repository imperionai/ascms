// src/components/admin/receipts/ReceiptsPageContent.tsx
//
// Single owner of useReceipts() for the receipts list page. Holds page/
// month/year/studentId state, composes ReceiptsFilters + ReceiptsTable +
// ReceiptsPagination — structurally identical to FeesPageContent/
// PaymentsPageContent.
//
// No action area — Receipt has no admin mutation route (confirmed:
// receipt.service.ts exposes no admin-triggered create/update/delete
// route; createReceiptService is invoked internally by
// payment.service.ts, not from a dedicated admin endpoint). Unlike
// FeesPageContent (GenerateFeesAction) and PaymentsPageContent
// (RecordOfflinePaymentAction), there is nothing to render in that slot.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReceipts } from '@/hooks/useReceipts';
import { ReceiptsFilters } from './ReceiptsFilters';
import { ReceiptsTable } from './ReceiptsTable';
import { ReceiptsPagination } from './ReceiptsPagination';

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) — same convention as
// FeesPageContent/PaymentsPageContent.
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export function ReceiptsPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [month, setMonth] = useState<number | undefined>(undefined);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [studentId, setStudentId] = useState<number | undefined>(undefined);

  const { data, isPending, isError, error, refetch, isFetching } = useReceipts({
    page,
    limit: DEFAULT_LIMIT,
    month,
    year,
    studentId,
  });

  // Any active filter resets to page 1 — otherwise a user could land on
  // an out-of-range page for the new, smaller filtered result set.
  function resetToFirstPage() {
    setPage(DEFAULT_PAGE);
  }

  function handleMonthChange(value: number | undefined) {
    setMonth(value);
    resetToFirstPage();
  }

  function handleYearChange(value: number | undefined) {
    setYear(value);
    resetToFirstPage();
  }

  function handleStudentChange(value: number | undefined) {
    setStudentId(value);
    resetToFirstPage();
  }

  const isFiltered = month !== undefined || year !== undefined || studentId !== undefined;

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load receipts</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the receipts list.'}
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
      <ReceiptsFilters
        month={month}
        year={year}
        studentId={studentId}
        onMonthChange={handleMonthChange}
        onYearChange={handleYearChange}
        onStudentChange={handleStudentChange}
      />

      <div className="rounded-lg border border-border bg-card">
        <ReceiptsTable
          receipts={data?.receipts ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <ReceiptsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  );
}