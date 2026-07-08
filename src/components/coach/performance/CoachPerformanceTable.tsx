// src/components/coach/performance/CoachPerformanceTable.tsx
//
// Table shell for the coach's own performance history. Handles loading
// (skeleton rows) and empty states internally, same pattern as
// StudentsTable — the page owner only supplies isLoading/data/isFiltered.
// No Actions column -- this view is read-only per Batch 7b scope, unlike
// StudentsTable's sr-only Actions column (which links to a detail page).

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { CoachPerformanceTableRow } from './CoachPerformanceTableRow';
import type { PerformanceRecord } from '@/frontend/types/performance';

interface CoachPerformanceTableProps {
  performances: PerformanceRecord[];
  isLoading: boolean;
  /** True when the student filter is active — swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 8;
const SKELETON_ROW_COUNT = 8;

export function CoachPerformanceTable({
  performances,
  isLoading,
  isFiltered,
}: CoachPerformanceTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Student</TableHead>
          <TableHead>Punctuality</TableHead>
          <TableHead>Technique</TableHead>
          <TableHead>Fitness</TableHead>
          <TableHead>Discipline</TableHead>
          <TableHead>Remarks</TableHead>
          <TableHead>Recorded</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
            <TableRow key={i}>
              {Array.from({ length: COLUMN_COUNT }, (_, j) => (
                <TableCell key={j}>
                  <Skeleton className="h-4 w-full max-w-32" />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : performances.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered
                ? 'No evaluations match this filter.'
                : 'No evaluations recorded yet.'}
            </TableCell>
          </TableRow>
        ) : (
          performances.map((performance) => (
            <CoachPerformanceTableRow key={performance.id} performance={performance} />
          ))
        )}
      </TableBody>
    </Table>
  );
}