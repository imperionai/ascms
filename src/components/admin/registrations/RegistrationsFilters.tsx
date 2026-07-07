// src/components/admin/registrations/RegistrationsFilters.tsx
//
// Status filter only — no search input, unlike SportsFilters. Confirmed
// listRegistrationsSchema (src/lib/validators/registration.ts) only
// accepts page/limit/status, no search param.

'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { RegistrationStatus } from '@/frontend/types/registration'

/** Sentinel for "no status filter" -- Select can't carry an undefined value. */
const ALL_STATUSES = 'ALL' as const

interface RegistrationsFiltersProps {
  status: RegistrationStatus | undefined
  onStatusChange: (status: RegistrationStatus | undefined) => void
}

export function RegistrationsFilters({ status, onStatusChange }: RegistrationsFiltersProps) {
  return (
    <Select
      value={status ?? ALL_STATUSES}
      onValueChange={(value) =>
        onStatusChange(value === ALL_STATUSES ? undefined : (value as RegistrationStatus))
      }
    >
      <SelectTrigger className="sm:w-48" aria-label="Filter by status">
        <SelectValue placeholder="All statuses" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
        <SelectItem value="PENDING">Pending</SelectItem>
        <SelectItem value="APPROVED">Approved</SelectItem>
        <SelectItem value="REJECTED">Rejected</SelectItem>
      </SelectContent>
    </Select>
  )
}