// src/components/admin/registrations/RegistrationsTable.tsx

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { Skeleton } from '@/components/shared/Skeleton'
import { RegistrationTableRow } from './RegistrationTableRow'
import type { RegistrationListItem } from '@/frontend/types/registration'

interface RegistrationsTableProps {
  registrations: RegistrationListItem[]
  isLoading: boolean
  isFiltered: boolean
}

const COLUMN_COUNT = 8
const SKELETON_ROW_COUNT = 8

export function RegistrationsTable({
  registrations,
  isLoading,
  isFiltered,
}: RegistrationsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Full Name</TableHead>
          <TableHead>Username</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Sport</TableHead>
          <TableHead>Batch</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Requested</TableHead>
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
        ) : registrations.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={COLUMN_COUNT}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {isFiltered ? 'No registrations match your filter.' : 'No registration requests yet.'}
            </TableCell>
          </TableRow>
        ) : (
          registrations.map((registration) => (
            <RegistrationTableRow key={registration.id} registration={registration} />
          ))
        )}
      </TableBody>
    </Table>
  )
}