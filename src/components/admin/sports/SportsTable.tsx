// src/components/admin/sports/SportsTable.tsx

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { Skeleton } from '@/components/shared/Skeleton'
import { SportTableRow } from './SportTableRow'
import type { SportListItem } from '@/frontend/types/sport'

interface SportsTableProps {
  sports: SportListItem[]
  isLoading: boolean
  /** True when a search/status filter is active -- swaps the empty-state copy. */
  isFiltered: boolean
}

const COLUMN_COUNT = 6
const SKELETON_ROW_COUNT = 8

export function SportsTable({ sports, isLoading, isFiltered }: SportsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Batches</TableHead>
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
        ) : sports.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered ? 'No sports match your filters.' : 'No sports yet.'}
            </TableCell>
          </TableRow>
        ) : (
          sports.map((sport) => <SportTableRow key={sport.id} sport={sport} />)
        )}
      </TableBody>
    </Table>
  )
}