// src/components/student/performance/StudentPerformanceTable.tsx
//
// Table shell for the student's own performance history. Handles loading
// (skeleton rows) and empty states internally, same pattern as
// CoachPerformanceTable. No isFiltered prop -- this endpoint has no
// filter params at all (studentId isn't even a valid param on this
// route), so there is only one empty-state message, same reasoning as
// CoachStudentsTable.
//
// 7 columns, not 8 -- createdAt (when the record was written) is omitted
// here since it's an internal audit detail more relevant to the coach who
// records it than the student viewing their own history; Coach (who
// evaluated them) replaces it as more useful context for this audience.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { StudentPerformanceTableRow } from './StudentPerformanceTableRow';
import type { PerformanceRecord } from '@/frontend/types/performance';

interface StudentPerformanceTableProps {
  performances: PerformanceRecord[];
  isLoading: boolean;
}

const COLUMN_COUNT = 7;
const SKELETON_ROW_COUNT = 8;

export function StudentPerformanceTable({ performances, isLoading }: StudentPerformanceTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Coach</TableHead>
          <TableHead>Punctuality</TableHead>
          <TableHead>Technique</TableHead>
          <TableHead>Fitness</TableHead>
          <TableHead>Discipline</TableHead>
          <TableHead>Remarks</TableHead>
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
              Your coaches haven&apos;t recorded any performance evaluations yet.
            </TableCell>
          </TableRow>
        ) : (
          performances.map((performance) => (
            <StudentPerformanceTableRow key={performance.id} performance={performance} />
          ))
        )}
      </TableBody>
    </Table>
  );
}