// src/components/admin/coaches/CoachesFilters.tsx
//
// Search + status filter bar above the coaches table. Mirrors
// StudentsFilters exactly -- debounced search (300ms), immediate status
// select.

'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CoachStatus } from '@/frontend/types/coach';

const DEBOUNCE_MS = 300;

/** Sentinel for "no status filter" -- Select can't carry an undefined value. */
const ALL_STATUSES = 'ALL' as const;

interface CoachesFiltersProps {
  search: string;
  status: CoachStatus | undefined;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: CoachStatus | undefined) => void;
}

export function CoachesFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: CoachesFiltersProps) {
  // Local buffer so every keystroke re-renders only this input, not the
  // page-level query params (and therefore not the coaches query) until
  // the debounce settles.
  const [searchInput, setSearchInput] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onSearchChange(searchInput);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        placeholder="Search by name, username, or phone..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="sm:max-w-xs"
        aria-label="Search coaches"
      />
      <Select
        value={status ?? ALL_STATUSES}
        onValueChange={(value) =>
          onStatusChange(value && value !== ALL_STATUSES ? (value as CoachStatus) : undefined)
        }
      >
        <SelectTrigger className="sm:w-40" aria-label="Filter by status">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
          <SelectItem value="ACTIVE">Active</SelectItem>
          <SelectItem value="INACTIVE">Inactive</SelectItem>
          <SelectItem value="SUSPENDED">Suspended</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
