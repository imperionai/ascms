// src/components/admin/batches/BatchesFilters.tsx
//
// Search + status filter + sport filter bar above the batches table.
// Mirrors CoachesFilters -- debounced search (300ms), immediate status
// select -- with one addition: a sport select, since listBatchesSchema
// supports filtering by sportId. Sport options are sourced via useSports
// (read-only reuse of the existing Sport Management hook, per Phase 5.6
// planning) -- fetched once at a generous limit, filtered to active sports
// only for the dropdown (a batch's sport is locked at creation, but a
// deactivated sport can still have existing batches worth filtering by --
// so "All sports" always includes every sport regardless of its own
// isActive state; only the dropdown options list is capped to a sane size).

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
import { useSports } from '@/hooks/useSports';

const DEBOUNCE_MS = 300;
const SPORT_OPTIONS_LIMIT = 100;

/** Sentinels for "no filter" -- Select can't carry an undefined value. */
const ALL_STATUSES = 'ALL' as const;
const ALL_SPORTS = 'ALL' as const;

interface BatchesFiltersProps {
  search: string;
  isActive: 'true' | 'false' | undefined;
  sportId: number | undefined;
  onSearchChange: (value: string) => void;
  onStatusChange: (isActive: 'true' | 'false' | undefined) => void;
  onSportChange: (sportId: number | undefined) => void;
}

export function BatchesFilters({
  search,
  isActive,
  sportId,
  onSearchChange,
  onStatusChange,
  onSportChange,
}: BatchesFiltersProps) {
  // Local buffer so every keystroke re-renders only this input, not the
  // page-level query params (and therefore not the batches query) until
  // the debounce settles.
  const [searchInput, setSearchInput] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: sportsData } = useSports({ limit: SPORT_OPTIONS_LIMIT });
  const sportOptions = sportsData?.sports ?? [];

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
        placeholder="Search by batch name..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="sm:max-w-xs"
        aria-label="Search batches"
      />
      <Select
        value={isActive ?? ALL_STATUSES}
        onValueChange={(value) =>
          onStatusChange(value && value !== ALL_STATUSES ? (value as 'true' | 'false') : undefined)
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
      <Select
        value={sportId !== undefined ? String(sportId) : ALL_SPORTS}
        onValueChange={(value) =>
          onSportChange(value && value !== ALL_SPORTS ? Number(value) : undefined)
        }
      >
        <SelectTrigger className="sm:w-44" aria-label="Filter by sport">
          <SelectValue placeholder="All sports" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_SPORTS}>All sports</SelectItem>
          {sportOptions.map((sport) => (
            <SelectItem key={sport.id} value={String(sport.id)}>
              {sport.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}