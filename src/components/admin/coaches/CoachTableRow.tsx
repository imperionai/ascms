// src/components/admin/coaches/CoachTableRow.tsx
//
// One row in the coaches table. Presentational only -- no data fetching or
// mutation logic. "View Details" is a plain next/link styled with
// buttonVariants, same pattern as StudentTableRow.

import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { buttonVariants } from '@/components/ui/button';
import { TableRow, TableCell } from '@/components/ui/table';
import { Avatar } from '@/components/shared/Avatar';
import { CoachStatusBadge } from './CoachStatusBadge';
import { cn } from '@/frontend/utils/cn';
import type { CoachListItem } from '@/frontend/types/coach';

interface CoachTableRowProps {
  coach: CoachListItem;
}

export function CoachTableRow({ coach }: CoachTableRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar name={coach.fullName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{coach.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">@{coach.user.username}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {coach.specialization ?? <span className="text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="text-sm text-foreground">{coach.phone}</TableCell>
      <TableCell className="text-sm text-foreground">
        {coach.activeBatchCount} {coach.activeBatchCount === 1 ? 'batch' : 'batches'}
      </TableCell>
      <TableCell>
        <CoachStatusBadge status={coach.user.status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(coach.joiningDate), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        <Link
          href={`/coaches/${coach.id}`}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          View Details
        </Link>
      </TableCell>
    </TableRow>
  );
}
