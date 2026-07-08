// src/components/student/performance/StudentPerformanceTableRow.tsx
//
// One row in the student's own performance history table. Presentational
// only -- read-only view, no actions. Shows the recording coach's name
// (relevant to a student who may have been coached by more than one
// person over time), unlike the coach-side table which shows the
// student's name instead.

import { format, parseISO } from 'date-fns';
import { TableRow, TableCell } from '@/components/ui/table';
import type { PerformanceRecord } from '@/frontend/types/performance';

interface StudentPerformanceTableRowProps {
  performance: PerformanceRecord;
}

export function StudentPerformanceTableRow({ performance }: StudentPerformanceTableRowProps) {
  return (
    <TableRow>
      <TableCell className="text-sm text-foreground">
        {format(parseISO(performance.evaluationDate), 'MMM d, yyyy')}
      </TableCell>
      <TableCell className="text-sm text-foreground">{performance.coach.fullName}</TableCell>
      <TableCell className="text-sm text-foreground">{performance.punctuality}</TableCell>
      <TableCell className="text-sm text-foreground">{performance.technique}</TableCell>
      <TableCell className="text-sm text-foreground">{performance.fitness}</TableCell>
      <TableCell className="text-sm text-foreground">{performance.discipline}</TableCell>
      <TableCell>
        <p
          className="max-w-[220px] truncate text-sm text-foreground"
          title={performance.remarks ?? undefined}
        >
          {performance.remarks ?? '—'}
        </p>
      </TableCell>
    </TableRow>
  );
}