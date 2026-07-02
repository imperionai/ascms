// src/components/admin/sports/SportsFilters.tsx

'use client'

import { useEffect, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const DEBOUNCE_MS = 300

/** Sentinel for "no isActive filter" -- Select can't carry an undefined value. */
const ALL_STATUSES = 'ALL' as const

interface SportsFiltersProps {
  search: string
  isActive: boolean | undefined
  onSearchChange: (value: string) => void
  onIsActiveChange: (isActive: boolean | undefined) => void
}

export function SportsFilters({
  search,
  isActive,
  onSearchChange,
  onIsActiveChange,
}: SportsFiltersProps) {
  // Local buffer so every keystroke re-renders only this input, not the
  // page-level query params (and therefore not the sports query) until
  // the debounce settles.
  const [searchInput, setSearchInput] = useState(search)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onSearchChange(searchInput)
    }, DEBOUNCE_MS)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        placeholder="Search sports..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="sm:max-w-xs"
        aria-label="Search sports"
      />
      <Select
        value={isActive === undefined ? ALL_STATUSES : isActive ? 'true' : 'false'}
        onValueChange={(value) =>
          onIsActiveChange(
            value === ALL_STATUSES ? undefined : value === 'true',
          )
        }
      >
        <SelectTrigger className="sm:w-40" aria-label="Filter by status">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
          <SelectItem value="true">Active</SelectItem>
          <SelectItem value="false">Inactive</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}