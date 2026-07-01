// src/components/admin/students/StudentsFilters.tsx
//
// Search + status filter bar above the students table. Search input is
// debounced locally (300ms) so keystrokes don't trigger a query on every
// character — only the settled value propagates up via onSearchChange.
// Status select propagates immediately since it's a discrete choice.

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
import type { StudentStatus } from '@/frontend/types/student';

const DEBOUNCE_MS = 300;

/** Sentinel for "no status filter" — Select can't carry an undefined value. */
const ALL_STATUSES = 'ALL' as const;

interface StudentsFiltersProps {
  search: string;
  status: StudentStatus | undefined;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: StudentStatus | undefined) => void;
}

export function StudentsFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: StudentsFiltersProps) {
  // Local buffer so every keystroke re-renders only this input, not the
  // page-level query params (and therefore not the students query) until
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
        placeholder="Search by name, username, or phone…"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="sm:max-w-xs"
        aria-label="Search students"
      />
      <Select
        value={status ?? ALL_STATUSES}
        onValueChange={(value) =>
          onStatusChange(value && value !== ALL_STATUSES ? (value as StudentStatus) : undefined)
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