// src/components/admin/batches/BatchesTable.tsx
//
// Table shell for the batches list. Handles loading (skeleton rows) and
// empty states internally, same pattern as CoachesTable.

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { BatchTableRow } from './BatchTableRow';
import type { BatchListItem } from '@/frontend/types/batch';

interface BatchesTableProps {
  batches: BatchListItem[];
  isLoading: boolean;
  /** True when a search/status/sport filter is active -- swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 8;
const SKELETON_ROW_COUNT = 8;

export function BatchesTable({ batches, isLoading, isFiltered }: BatchesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Batch</TableHead>
          <TableHead>Coach</TableHead>
          <TableHead>Schedule</TableHead>
          <TableHead>Enrolled</TableHead>
          <TableHead>Fee</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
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
        ) : batches.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered ? 'No batches match your filters.' : 'No batches yet.'}
            </TableCell>
          </TableRow>
        ) : (
          batches.map((batch) => <BatchTableRow key={batch.id} batch={batch} />)
        )}
      </TableBody>
    </Table>
  );
}