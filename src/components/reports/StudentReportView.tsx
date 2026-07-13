// src/components/reports/StudentReportView.tsx
//
// Single owner of useStudentReport() for the Student Report page. `type`/
// `from`/`to` remain local state (report-specific, not part of the shared
// foundation); search/sportId/batchId now come from useAdminListFilters
// (Phase 8.1 Batch 8c). Reset clears both — the shared filters via
// resetFilters() AND type/from/to back to their defaults, since Reset
// Filters should restore the whole filter bar to its initial state, not
// just the AdminFilterBar-owned portion.
//
// No pagination exists on this report (confirmed against
// report.service.ts — getStudentReport has no skip/take, total =
// students.length) — useAdminListFilters' page/setPage are simply unused
// here.
//
// CSV export intentionally does NOT include search/sportId/batchId — only
// type/from/to, unchanged from before this batch. Extending export would
// touch exportReportCsv, which also serves Financial/Batch/Payment/Receipt
// exports, explicitly out of scope for this batch.
//
// Phase 8.1 Batch 8a: the old separate Batch/Sport columns are merged
// into one "Sport / Batch" column listing EVERY active enrollment for a
// student, not just the first.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { useStudentReport } from '@/hooks/useStudentReport';
import { useAdminListFilters } from '@/hooks/useAdminListFilters';
import { StudentReportFilters } from './StudentReportFilters';
import { ExportButton } from './ExportButton';
import { formatCurrency } from '@/frontend/utils/currency';
import { format, parseISO } from 'date-fns';
import type { StudentReportType, StudentReportActiveBatch } from '@/frontend/types/report';

const DEFAULT_TYPE: StudentReportType = 'active';
const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 8;

function ActiveBatchesCell({ activeBatches }: { activeBatches: StudentReportActiveBatch[] }) {
  if (activeBatches.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <div className="space-y-1">
      {activeBatches.map((ab, i) => (
        <div key={`${ab.sportName}-${ab.batchName}-${i}`} className="min-w-0">
          <p className="truncate text-sm text-foreground">{ab.sportName}</p>
          <p className="truncate text-xs text-muted-foreground">{ab.batchName}</p>
        </div>
      ))}
    </div>
  );
}

export function StudentReportView() {
  const [type, setType] = useState<StudentReportType>(DEFAULT_TYPE);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);

  const {
    filters,
    onSearchChange,
    onSportChange,
    onBatchChange,
    resetFilters,
  } = useAdminListFilters();

  const params = {
    type,
    from,
    to,
    search: filters.search || undefined,
    sportId: filters.sportId,
    batchId: filters.batchId,
  };
  const { data, isPending, isError, error, refetch, isFetching } = useStudentReport(params);

  // pendingFees is only ever non-null for type === 'pending_fees' (see
  // getStudentReport) -- the column is shown for every type since the
  // backend always includes the field, but it will read as "—" (null) for
  // the other three types rather than a misleading 0.
  const showPendingFeesColumn = type === 'pending_fees';

  function handleTypeChange(next: StudentReportType) {
    setType(next);
    setFrom(undefined);
    setTo(undefined);
  }

  function handleReset() {
    setType(DEFAULT_TYPE);
    setFrom(undefined);
    setTo(undefined);
    resetFilters();
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load the student report</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the report.'}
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <StudentReportFilters
            type={type}
            from={from}
            to={to}
            search={filters.search}
            sportId={filters.sportId}
            batchId={filters.batchId}
            onTypeChange={handleTypeChange}
            onFromChange={setFrom}
            onToChange={setTo}
            onSearchChange={onSearchChange}
            onSportChange={onSportChange}
            onBatchChange={onBatchChange}
          />
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            Reset Filters
          </Button>
        </div>
        <ExportButton params={{ report: 'students', type, from, to }} />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Sport / Batch</TableHead>
              <TableHead>Joined</TableHead>
              {showPendingFeesColumn && <TableHead>Pending Fees</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
                <TableRow key={i}>
                  {Array.from(
                    { length: showPendingFeesColumn ? COLUMN_COUNT : COLUMN_COUNT - 1 },
                    (_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full max-w-32" />
                      </TableCell>
                    ),
                  )}
                </TableRow>
              ))
            ) : (data?.students.length ?? 0) === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showPendingFeesColumn ? COLUMN_COUNT : COLUMN_COUNT - 1}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No students match this report.
                </TableCell>
              </TableRow>
            ) : (
              data?.students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium text-foreground">{student.fullName}</TableCell>
                  <TableCell>{student.username}</TableCell>
                  <TableCell>{student.phone}</TableCell>
                  <TableCell>
                    <ActiveBatchesCell activeBatches={student.activeBatches} />
                  </TableCell>
                  <TableCell>{format(parseISO(student.joiningDate), 'MMM d, yyyy')}</TableCell>
                  {showPendingFeesColumn && (
                    <TableCell>
                      {student.pendingFees !== null ? formatCurrency(student.pendingFees) : '—'}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {!isPending && (
        <p className="text-sm text-muted-foreground">
          {data?.total ?? 0} student{data?.total === 1 ? '' : 's'}
        </p>
      )}
    </div>
  );
}