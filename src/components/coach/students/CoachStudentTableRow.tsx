// src/components/coach/students/CoachStudentTableRow.tsx
//
// One row in the coach's student list. Presentational only -- no data
// fetching or mutation logic, and no action column, since a coach has no
// write access to student records (read-only view).

import { format, parseISO } from 'date-fns';
import { TableRow, TableCell } from '@/components/ui/table';
import { Avatar } from '@/components/shared/Avatar';
import { CoachStudentStatusBadge } from './CoachStudentStatusBadge';
import type { CoachPortalStudent } from '@/frontend/types/coachPortal';

interface CoachStudentTableRowProps {
  student: CoachPortalStudent;
}

function formatGender(gender: string): string {
  return gender.charAt(0) + gender.slice(1).toLowerCase();
}

export function CoachStudentTableRow({ student }: CoachStudentTableRowProps) {
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar name={student.fullName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{student.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">@{student.user.username}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-sm text-foreground">{formatGender(student.gender)}</TableCell>
      <TableCell className="text-sm text-foreground">{student.phone}</TableCell>
      <TableCell className="text-sm text-foreground">{student.batch.name}</TableCell>
      <TableCell className="text-sm text-foreground">{student.sport.name}</TableCell>
      <TableCell>
        <CoachStudentStatusBadge status={student.user.status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(student.joiningDate), 'MMM d, yyyy')}
      </TableCell>
    </TableRow>
  );
}
