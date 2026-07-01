// src/components/admin/students/StudentsTable.tsx
//
// Table shell for the students list. Handles loading (skeleton rows) and
// empty states internally, same pattern as TopListCard from the dashboard
// (Phase 5.2) — the page owner (Batch 3) only needs to pass isLoading/data.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { StudentTableRow } from './StudentTableRow';
import type { StudentListItem } from '@/frontend/types/student';

interface StudentsTableProps {
  students: StudentListItem[];
  isLoading: boolean;
  /** True when a search/status filter is active — swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 8;

export function StudentsTable({ students, isLoading, isFiltered }: StudentsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student</TableHead>
          <TableHead>Batch</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Joined</TableHead>
          <TableHead className="sr-only">Actions</TableHead>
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
              {isFiltered ? 'No students match your filters.' : 'No students yet.'}
            </TableCell>
          </TableRow>
        ) : (
          students.map((student) => <StudentTableRow key={student.id} student={student} />)
        )}
      </TableBody>
    </Table>
  );
}