// src/components/admin/coaches/CoachesTable.tsx
//
// Table shell for the coaches list. Handles loading (skeleton rows) and
// empty states internally, same pattern as StudentsTable.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { CoachTableRow } from './CoachTableRow';
import type { CoachListItem } from '@/frontend/types/coach';

interface CoachesTableProps {
  coaches: CoachListItem[];
  isLoading: boolean;
  /** True when a search/status filter is active -- swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 7;
const SKELETON_ROW_COUNT = 8;

export function CoachesTable({ coaches, isLoading, isFiltered }: CoachesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Coach</TableHead>
          <TableHead>Specialization</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Active Batches</TableHead>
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
        ) : coaches.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered ? 'No coaches match your filters.' : 'No coaches yet.'}
            </TableCell>
          </TableRow>
        ) : (
          coaches.map((coach) => <CoachTableRow key={coach.id} coach={coach} />)
        )}
      </TableBody>
    </Table>
  );
}
