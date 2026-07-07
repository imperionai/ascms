// src/components/coach/students/CoachStudentsTable.tsx
//
// Table shell for the coach's own student list. Handles loading (skeleton
// rows) and empty states internally, same pattern as CoachesTable. No
// isFiltered prop -- this endpoint has no search/filter params, so there
// is only one empty-state message.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { CoachStudentTableRow } from './CoachStudentTableRow';
import type { CoachPortalStudent } from '@/frontend/types/coachPortal';

interface CoachStudentsTableProps {
  students: CoachPortalStudent[];
  isLoading: boolean;
}

const COLUMN_COUNT = 7;
const SKELETON_ROW_COUNT = 8;

export function CoachStudentsTable({ students, isLoading }: CoachStudentsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student</TableHead>
          <TableHead>Gender</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Batch</TableHead>
          <TableHead>Sport</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Joined</TableHead>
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
        ) : students.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              No students assigned yet.
            </TableCell>
          </TableRow>
        ) : (
          students.map((student) => (
            <CoachStudentTableRow key={student.id} student={student} />
          ))
        )}
      </TableBody>
    </Table>
  );
}