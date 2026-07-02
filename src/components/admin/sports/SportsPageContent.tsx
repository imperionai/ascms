// src/components/admin/sports/SportsPageContent.tsx

'use client'

import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSports } from '@/hooks/useSports'
import { SportsFilters } from './SportsFilters'
import { SportsTable } from './SportsTable'
import { SportsPagination } from './SportsPagination'
import { CreateSportAction } from './CreateSportAction'

// Mirrors paginationSchema in src/lib/validators/common.ts exactly
// (page default 1, limit default 20, limit max 100) -- same convention as
// CoachesPageContent.
const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 20

export function SportsPageContent() {
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [isActive, setIsActive] = useState<boolean | undefined>(undefined)
  const [search, setSearch] = useState('')

  const { data, isPending, isError, error, refetch, isFetching } = useSports({
    page,
    limit: DEFAULT_LIMIT,
    isActive: isActive === undefined ? undefined : isActive ? 'true' : 'false',
    search: search || undefined,
  })

  // Any active filter/search resets to page 1 -- otherwise a user could
  // land on an out-of-range page for the new, smaller filtered result set.
  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(DEFAULT_PAGE)
  }

  function handleIsActiveChange(value: boolean | undefined) {
    setIsActive(value)
    setPage(DEFAULT_PAGE)
  }

  const isFiltered = search.trim().length > 0 || isActive !== undefined

  // ── Error state ──────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load sports</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the sports list.'}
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

  // ── Loading + loaded states ─────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SportsFilters
          search={search}
          isActive={isActive}
          onSearchChange={handleSearchChange}
          onIsActiveChange={handleIsActiveChange}
        />
        <CreateSportAction />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <SportsTable sports={data?.sports ?? []} isLoading={isPending} isFiltered={isFiltered} />
      </div>

      <SportsPagination
        pagination={data?.pagination}
        isLoading={isPending}
        onPageChange={setPage}
      />
    </div>
  )
}