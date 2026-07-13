// src/components/admin/registrations/RegistrationsPageContent.tsx
//
// Single owner of useRegistrations() for the registrations list page.
// Filter state now lives in the shared useAdminListFilters hook
// (Phase 8.1 Batch 8c) -- this component only feeds useRegistrations()
// with the resulting filters and renders RegistrationsFilters/
// RegistrationsTable/RegistrationsPagination.

'use client'

import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useAdminListFilters } from '@/hooks/useAdminListFilters'
import { RegistrationsFilters } from './RegistrationsFilters'
import { RegistrationsTable } from './RegistrationsTable'
import { RegistrationsPagination } from './RegistrationsPagination'
import type { RegistrationStatus } from '@/frontend/types/registration'

const DEFAULT_LIMIT = 20

export function RegistrationsPageContent() {
  const {
    filters,
    isFiltered,
    setPage,
    onSearchChange,
    onSportChange,
    onBatchChange,
    onStatusChange,
    resetFilters,
  } = useAdminListFilters<RegistrationStatus>()

  const { data, isPending, isError, error, refetch, isFetching } = useRegistrations({
    page: filters.page,
    limit: DEFAULT_LIMIT,
    search: filters.search || undefined,
    sportId: filters.sportId,
    batchId: filters.batchId,
    status: filters.status,
  })

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load registrations</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the registrations list.'}
        </p>
        <Button
          variant="default"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="mt-4"
        >
          <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
          {isFetching ? 'Retrying…' : 'Retry'}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <RegistrationsFilters
          search={filters.search}
          sportId={filters.sportId}
          batchId={filters.batchId}
          status={filters.status}
          isFiltered={isFiltered}
          onSearchChange={onSearchChange}
          onSportChange={onSportChange}
          onBatchChange={onBatchChange}
          onStatusChange={onStatusChange}
          onReset={resetFilters}
        />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <RegistrationsTable
          registrations={data?.registrations ?? []}
          isLoading={isPending}
          isFiltered={isFiltered}
        />
      </div>

      <RegistrationsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  )
}