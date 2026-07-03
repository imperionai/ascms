// src/components/admin/fees/FeesTable.tsx
//
// Table shell for the fees list. Handles loading (skeleton rows) and
// empty states internally — same pattern as CoachesTable.
//
// No "View Details" column — Fee Management has no detail page in this
// phase (per approved 5.7A scope). Actions column exists structurally
// but is populated in Batch 5 (WaiveFeeAction wired into FeeTableRow).

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/shared/Skeleton';
import { FeeTableRow } from './FeeTableRow';
import type { FeeListItem } from '@/frontend/types/fee';

interface FeesTableProps {
  fees: FeeListItem[];
  isLoading: boolean;
  /** True when a status/month/year/student filter is active — swaps the empty-state copy. */
  isFiltered: boolean;
}

const COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 8;

export function FeesTable({ fees, isLoading, isFiltered }: FeesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student</TableHead>
          <TableHead>Period</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Status</TableHead>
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
        ) : fees.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered ? 'No fee records match your filters.' : 'No fee records yet.'}
            </TableCell>
          </TableRow>
        ) : (
          fees.map((fee) => <FeeTableRow key={fee.id} fee={fee} />)
        )}
      </TableBody>
    </Table>
  );
}