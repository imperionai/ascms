// src/hooks/useAdminListFilters.ts
'use client';

import { useState } from 'react';

// Shared filter-state foundation for every admin list page (Fees,
// Payments, Receipts today; Students, Coaches, Registrations, Performance,
// Reports as they adopt it later — Phase 8.1 Batch 8b).
//
// Owns exactly the state every admin list module needs: page, search,
// sportId, batchId, status, month, year — plus the handlers that change
// them. Every handler resets page to 1 automatically (a single definition,
// not one per module), and changing sport automatically clears batch
// (the Sport -> Batch cascade), since a previously-selected batch under a
// different sport is no longer a valid selection.
//
// Debouncing search is NOT done here — that lives in AdminFilterBar,
// matching every existing filter component's precedent (FeesFilters,
// BatchesFilters, etc. all debounce internally, calling the parent's
// onChange only once the debounce settles). This hook only ever receives
// an already-settled search value.
//
// Generic over TStatus so each module supplies its own status enum
// (FeeStatus, PaymentStatus, StudentStatus, ...) without this file needing
// to know about any of them.

export interface AdminListFiltersState<TStatus extends string = string> {
  page: number;
  search: string;
  sportId: number | undefined;
  batchId: number | undefined;
  status: TStatus | undefined;
  month: number | undefined;
  year: number | undefined;
}

export interface UseAdminListFiltersOptions<TStatus extends string = string> {
  defaultPage?: number;
  defaultSearch?: string;
  defaultSportId?: number;
  defaultBatchId?: number;
  defaultStatus?: TStatus;
  defaultMonth?: number;
  defaultYear?: number;
}

export interface UseAdminListFiltersResult<TStatus extends string = string> {
  filters: AdminListFiltersState<TStatus>;
  /** True when any filter (search/sport/batch/status/month/year) is active. */
  isFiltered: boolean;
  setPage: (page: number) => void;
  onSearchChange: (value: string) => void;
  onSportChange: (sportId: number | undefined) => void;
  onBatchChange: (batchId: number | undefined) => void;
  onStatusChange: (status: TStatus | undefined) => void;
  onMonthChange: (month: number | undefined) => void;
  onYearChange: (year: number | undefined) => void;
  /** Clears every filter and returns to page 1 in one call. */
  resetFilters: () => void;
}

export function useAdminListFilters<TStatus extends string = string>(
  options: UseAdminListFiltersOptions<TStatus> = {},
): UseAdminListFiltersResult<TStatus> {
  const [page, setPage] = useState(options.defaultPage ?? 1);
  const [search, setSearch] = useState(options.defaultSearch ?? '');
  const [sportId, setSportId] = useState<number | undefined>(options.defaultSportId);
  const [batchId, setBatchId] = useState<number | undefined>(options.defaultBatchId);
  const [status, setStatus] = useState<TStatus | undefined>(options.defaultStatus);
  const [month, setMonth] = useState<number | undefined>(options.defaultMonth);
  const [year, setYear] = useState<number | undefined>(options.defaultYear);

  function resetToFirstPage() {
    setPage(1);
  }

  function onSearchChange(value: string) {
    setSearch(value);
    resetToFirstPage();
  }

  function onSportChange(value: number | undefined) {
    setSportId(value);
    // Cascading reset: a batch selected under the previous sport is no
    // longer a valid choice once the sport changes.
    setBatchId(undefined);
    resetToFirstPage();
  }

  function onBatchChange(value: number | undefined) {
    setBatchId(value);
    resetToFirstPage();
  }

  function onStatusChange(value: TStatus | undefined) {
    setStatus(value);
    resetToFirstPage();
  }

  function onMonthChange(value: number | undefined) {
    setMonth(value);
    resetToFirstPage();
  }

  function onYearChange(value: number | undefined) {
    setYear(value);
    resetToFirstPage();
  }

  function resetFilters() {
    setSearch('');
    setSportId(undefined);
    setBatchId(undefined);
    setStatus(undefined);
    setMonth(undefined);
    setYear(undefined);
    resetToFirstPage();
  }

  const isFiltered =
    search !== '' ||
    sportId !== undefined ||
    batchId !== undefined ||
    status !== undefined ||
    month !== undefined ||
    year !== undefined;

  return {
    filters: { page, search, sportId, batchId, status, month, year },
    isFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    onMonthChange,
    onYearChange,
    resetFilters,
  };
}