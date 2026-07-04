// src/components/reports/StudentReportView.tsx
//
// Single owner of useStudentReport() for the Student Report page. Holds
// type/from/to state, composes StudentReportFilters + a students table +
// ExportButton, and handles loading/error/retry -- same structure as
// FinancialReportView, adapted for a tabular (not chart-based) report.
//
// Filter state is local React state per Phase 5.8 decision #6.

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
import { StudentReportFilters } from './StudentReportFilters';
import { ExportButton } from './ExportButton';
import { formatCurrency } from '@/frontend/utils/currency';
import { format, parseISO } from 'date-fns';
import type { StudentReportType } from '@/frontend/types/report';

const DEFAULT_TYPE: StudentReportType = 'active';
const COLUMN_COUNT = 7;
const SKELETON_ROW_COUNT = 8;

export function StudentReportView() {
  const [type, setType] = useState<StudentReportType>(DEFAULT_TYPE);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [to, setTo] = useState<string | undefined>(undefined);

  const params = { type, from, to };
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StudentReportFilters
          type={type}
          from={from}
          to={to}
          onTypeChange={handleTypeChange}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        <ExportButton params={{ report: 'students', type, from, to }} />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Batch</TableHead>
              <TableHead>Sport</TableHead>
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
                  <TableCell>{student.batch ?? '—'}</TableCell>
                  <TableCell>{student.sport ?? '—'}</TableCell>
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