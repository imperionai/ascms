// src/components/admin/students/StudentTableRow.tsx
//
// One row in the students table. Presentational only — no data fetching or
// mutation logic. "View Details" is a plain next/link styled with
// buttonVariants (not Button's render prop) — avoids any uncertainty around
// composing base-ui primitives with next/link.

import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { buttonVariants } from '@/components/ui/button';
import { TableRow, TableCell } from '@/components/ui/table';
import { Avatar } from '@/components/shared/Avatar';
import { Badge } from '@/components/ui/badge';
import { StudentStatusBadge } from './StudentStatusBadge';
import { cn } from '@/frontend/utils/cn';
import type { StudentListItem } from '@/frontend/types/student';

interface StudentTableRowProps {
  student: StudentListItem;
}

export function StudentTableRow({ student }: StudentTableRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar gender={student.gender} name={student.fullName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{student.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">@{student.user.username}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        {student.activeBatches.length === 0 ? (
          <span className="text-sm text-muted-foreground">No active batch</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {student.activeBatches.map((b) => (
              <Badge key={b.id} variant="outline">
                {b.sport.name}
              </Badge>
            ))}
          </div>
        )}
      </TableCell>
      <TableCell className="text-sm text-foreground">{student.phone}</TableCell>
      <TableCell>
        <StudentStatusBadge status={student.user.status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(student.joiningDate), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        <Link
          href={`/students/${student.id}`}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          View Details
        </Link>
      </TableCell>
    </TableRow>
  );
}