// src/components/coach/performance/CoachPerformanceTableRow.tsx
//
// One row in the coach's performance history table. Presentational only —
// no data fetching, no actions (read-only per Batch 7b scope). No Avatar
// for the student cell -- PerformanceStudent only carries {id, fullName}
// (no gender field, unlike StudentListItem), so Avatar's required gender
// prop can't be supplied here; plain text is used instead.

import { format, parseISO } from 'date-fns';
import { TableRow, TableCell } from '@/components/ui/table';
import type { PerformanceRecord } from '@/frontend/types/performance';

interface CoachPerformanceTableRowProps {
  performance: PerformanceRecord;
}

export function CoachPerformanceTableRow({ performance }: CoachPerformanceTableRowProps) {
  return (
    <TableRow>
      <TableCell className="text-sm text-foreground">
        {format(parseISO(performance.evaluationDate), 'MMM d, yyyy')}
      </TableCell>
      <TableCell className="text-sm font-medium text-foreground">
        {performance.student.fullName}
      </TableCell>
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
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(performance.createdAt), 'MMM d, yyyy')}
      </TableCell>
    </TableRow>
  );
}