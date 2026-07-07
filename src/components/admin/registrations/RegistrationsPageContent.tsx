// src/components/admin/registrations/RegistrationsPageContent.tsx

'use client'

import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRegistrations } from '@/hooks/useRegistrations'
import { RegistrationsFilters } from './RegistrationsFilters'
import { RegistrationsTable } from './RegistrationsTable'
import { RegistrationsPagination } from './RegistrationsPagination'
import type { RegistrationStatus } from '@/frontend/types/registration'

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20) -- same convention as SportsPageContent.
const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 20

export function RegistrationsPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [status, setStatus] = useState<RegistrationStatus | undefined>(undefined)

  const { data, isPending, isError, error, refetch, isFetching } = useRegistrations({
    page,
    limit: DEFAULT_LIMIT,
    status,
  })

  function handleStatusChange(value: RegistrationStatus | undefined) {
    setStatus(value)
    setPage(DEFAULT_PAGE)
  }

  const isFiltered = status !== undefined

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
        <RegistrationsFilters status={status} onStatusChange={handleStatusChange} />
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