// src/components/admin/batches/BatchTableRow.tsx
//
// One row in the batches table. Presentational only -- no data fetching or
// mutation logic. "View Details" is a plain next/link styled with
// buttonVariants, same pattern as CoachTableRow. monthlyFee is already a
// string (route-serialized) -- rendered directly, no parsing needed.

import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { buttonVariants } from '@/components/ui/button';
import { TableRow, TableCell } from '@/components/ui/table';
import { BatchStatusBadge } from './BatchStatusBadge';
import { cn } from '@/frontend/utils/cn';
import type { BatchListItem } from '@/frontend/types/batch';

interface BatchTableRowProps {
  batch: BatchListItem;
}

export function BatchTableRow({ batch }: BatchTableRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{batch.name}</p>
          <p className="truncate text-xs text-muted-foreground">{batch.sport.name}</p>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">{batch.coach.fullName}</TableCell>
      <TableCell className="text-sm text-foreground">{batch.schedule}</TableCell>
      <TableCell className="text-sm text-foreground">
        {batch.currentCount}/{batch.maxCapacity}
      </TableCell>
      <TableCell className="text-sm text-foreground">₹{batch.monthlyFee}</TableCell>
      <TableCell>
        <BatchStatusBadge isActive={batch.isActive} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(batch.createdAt), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        <Link
          href={`/batches/${batch.id}`}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          View Details
        </Link>
      </TableCell>
    </TableRow>
  );
}