// src/components/admin/shared/AdminFilterBar.tsx
//
// Shared filter bar foundation for every admin list page (Fees, Payments,
// Receipts today; Students, Coaches, Registrations, Performance, Reports
// as they adopt it later — Phase 8.1 Batch 8b). Pairs with
// useAdminListFilters, which owns the state this component only renders
// and reports changes to.
//
// Every control is OPTIONAL and rendered only when its corresponding
// onChange callback is supplied — a page "configures which controls are
// visible" purely by choosing which props to pass, per the approved
// design. A module never needs to reimplement filter UI; it only supplies:
//   - which controls it wants (via which onChange props are present)
//   - statusOptions (its own status enum's value/label pairs)
//   - searchPlaceholder
//   - the current filter values + onChange callbacks (from useAdminListFilters)
//
// Sport options are fetched via useSports; Batch options via
// useBatchOptions, client-side filtered by the currently-selected sportId
// (the existing AssignBatchAction/TransferBatchAction cascading pattern,
// reused here for a filter bar instead of a form). This is populating a
// dropdown's available CHOICES, not filtering the table's result ROWS —
// the actual list query is always server-side filtered via the sportId/
// batchId query params passed to the backend (see useAdminListFilters'
// filters object), never filtered client-side.
//
// Search is debounced internally (300ms) — the parent only ever receives
// an already-settled value, matching every prior filter component's
// precedent (FeesFilters, BatchesFilters, etc).

'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSports } from '@/hooks/useSports';
import { useBatchOptions } from '@/hooks/useBatchOptions';

const DEBOUNCE_MS = 300;
const SPORT_OPTIONS_LIMIT = 100;
const MIN_YEAR = 2024;

/** Sentinels for "no filter" — Select can't carry an undefined value. */
const ALL_SPORTS = 'ALL' as const;
const ALL_BATCHES = 'ALL' as const;
const ALL_STATUSES = 'ALL' as const;
const ALL_MONTHS = 'ALL' as const;

const MONTHS: { value: number; label: string }[] = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export interface AdminFilterBarStatusOption<TStatus extends string> {
  value: TStatus;
  label: string;
}

interface AdminFilterBarProps<TStatus extends string = string> {
  // Search
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;

  // Sport (cascades into Batch)
  sportId?: number;
  onSportChange?: (sportId: number | undefined) => void;

  // Batch (dependent on Sport)
  batchId?: number;
  onBatchChange?: (batchId: number | undefined) => void;

  // Status — module supplies its own enum's options entirely
  status?: TStatus;
  onStatusChange?: (status: TStatus | undefined) => void;
  statusOptions?: AdminFilterBarStatusOption<TStatus>[];

  // Month (optional — e.g. Fees, Receipts)
  month?: number;
  onMonthChange?: (month: number | undefined) => void;

  // Year (optional — e.g. Fees, Receipts)
  year?: number;
  onYearChange?: (year: number | undefined) => void;

  // Reset
  onReset?: () => void;
  isFiltered?: boolean;
}

export function AdminFilterBar<TStatus extends string = string>({
  search,
  onSearchChange,
  searchPlaceholder = 'Search…',
  sportId,
  onSportChange,
  batchId,
  onBatchChange,
  status,
  onStatusChange,
  statusOptions,
  month,
  onMonthChange,
  year,
  onYearChange,
  onReset,
  isFiltered = false,
}: AdminFilterBarProps<TStatus>) {
  const showSearch = onSearchChange !== undefined;
  const showSport = onSportChange !== undefined;
  const showBatch = onBatchChange !== undefined;
  const showStatus = onStatusChange !== undefined && statusOptions !== undefined;
  const showMonth = onMonthChange !== undefined;
  const showYear = onYearChange !== undefined;
  const showReset = onReset !== undefined;

  // ── Search: local buffer + debounce, same pattern as every prior filter ──
  const [searchInput, setSearchInput] = useState(search ?? '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showSearch) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onSearchChange?.(searchInput);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Reflect an external reset (e.g. onReset clearing the parent's search
  // state back to '') into the local input buffer. Computed during render
  // (not an effect) — same pattern as the payment form's fixes: compare
  // against the last-seen search value and sync synchronously. The
  // debounce effect above still fires identically afterward (it depends
  // on searchInput, unaffected by how searchInput was set) — this only
  // removes one wasted render pass, not any behavior.
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    setPrevSearch(search);
    setSearchInput(search ?? '');
  }

  // ── Year: local buffer + debounce + validation, same pattern as FeesFilters ──
  const [yearInput, setYearInput] = useState(year !== undefined ? String(year) : '');
  const yearDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showYear) return;
    if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current);
    yearDebounceRef.current = setTimeout(() => {
      const trimmed = yearInput.trim();
      if (!trimmed) {
        onYearChange?.(undefined);
        return;
      }
      const parsed = Number(trimmed);
      if (/^\d{4}$/.test(trimmed) && parsed >= MIN_YEAR) {
        onYearChange?.(parsed);
      }
      // Invalid/partial input is left as-is in the input box but does not
      // update the filter — no error surfaced, since this is a filter bar,
      // not a submitted form.
    }, DEBOUNCE_MS);

    return () => {
      if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearInput]);

  // Same render-time pattern as the search buffer above — reflects an
  // external reset of `year` into the local input buffer without an
  // extra effect-triggered render pass. The year debounce effect above
  // still fires identically afterward, unaffected by how yearInput was set.
  const [prevYear, setPrevYear] = useState(year);
  if (year !== prevYear) {
    setPrevYear(year);
    setYearInput(year !== undefined ? String(year) : '');
  }

  // ── Sport options ──
  const { data: sportsData } = useSports({ limit: SPORT_OPTIONS_LIMIT });
  const sportOptions = sportsData?.sports ?? [];

  // ── Batch options — client-side filtered by the currently-selected
  // sport, to populate the dropdown's CHOICES only. The actual list
  // query's rows are always filtered server-side via batchId. ──
  const { data: batchOptionsData } = useBatchOptions();
  const batchOptions = (batchOptionsData?.batches ?? []).filter(
    (batch) => sportId === undefined || batch.sport.id === sportId,
  );

  function handleReset() {
    setSearchInput('');
    setYearInput('');
    onReset?.();
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {showSearch && (
        <Input
          placeholder={searchPlaceholder}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="sm:max-w-xs"
          aria-label={searchPlaceholder}
        />
      )}

      {showSport && (
        <Select
          value={sportId !== undefined ? String(sportId) : ALL_SPORTS}
          onValueChange={(value) =>
            onSportChange?.(value && value !== ALL_SPORTS ? Number(value) : undefined)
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
      )}

      {showBatch && (
        <Select
          value={batchId !== undefined ? String(batchId) : ALL_BATCHES}
          onValueChange={(value) =>
            onBatchChange?.(value && value !== ALL_BATCHES ? Number(value) : undefined)
          }
        >
          <SelectTrigger className="sm:w-44" aria-label="Filter by batch">
            <SelectValue
              placeholder={
                batchOptions.length === 0 && sportId !== undefined
                  ? 'No batches for this sport'
                  : 'All batches'
              }
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_BATCHES}>All batches</SelectItem>
            {batchOptions.map((batch) => (
              <SelectItem key={batch.id} value={String(batch.id)}>
                {batch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showStatus && (
        <Select
          value={(status ?? ALL_STATUSES) as TStatus}
          onValueChange={(value) =>
            onStatusChange?.(value && value !== ALL_STATUSES ? (value as TStatus) : undefined)
          }
        >
          <SelectTrigger className="sm:w-40" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
            {statusOptions!.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showMonth && (
        <Select
          value={month !== undefined ? String(month) : ALL_MONTHS}
          onValueChange={(value) =>
            onMonthChange?.(value && value !== ALL_MONTHS ? Number(value) : undefined)
          }
        >
          <SelectTrigger className="sm:w-40" aria-label="Filter by month">
            <SelectValue placeholder="All months" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_MONTHS}>All months</SelectItem>
            {MONTHS.map((m) => (
              <SelectItem key={m.value} value={String(m.value)}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showYear && (
        <Input
          placeholder="Year"
          value={yearInput}
          onChange={(e) => setYearInput(e.target.value)}
          inputMode="numeric"
          className="sm:w-24"
          aria-label="Filter by year"
        />
      )}

      {showReset && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          disabled={!isFiltered}
        >
          <X /> Reset Filters
        </Button>
      )}
    </div>
  );
}