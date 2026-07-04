// src/components/reports/BatchReportView.tsx
//
// Single owner of useBatchReport() for the Batch Report page. Holds
// type/sportId/coachId state, composes BatchReportFilters + OccupancyBar +
// ExportButton, and handles loading/error/retry -- same structure as
// StudentReportView, but uses the shared OccupancyBar chart (Batch 1)
// instead of a table, since occupancy is inherently a visual comparison.
//
// Filter state is local React state per Phase 5.8 decision #6.

'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBatchReport } from '@/hooks/useBatchReport';
import { BatchReportFilters } from './BatchReportFilters';
import { OccupancyBar } from './charts/OccupancyBar';
import { ExportButton } from './ExportButton';
import type { BatchReportType } from '@/frontend/types/report';

const DEFAULT_TYPE: BatchReportType = 'occupancy';

export function BatchReportView() {
  const [type, setType] = useState<BatchReportType>(DEFAULT_TYPE);
  const [sportId, setSportId] = useState<number | undefined>(undefined);
  const [coachId, setCoachId] = useState<number | undefined>(undefined);

  const params = { type, sportId, coachId };
  const { data, isPending, isError, error, refetch, isFetching } = useBatchReport(params);

  const isFiltered = sportId !== undefined || coachId !== undefined;

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Couldn&apos;t load the batch report</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : 'Something went wrong while fetching the report.'}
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
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BatchReportFilters
          type={type}
          sportId={sportId}
          coachId={coachId}
          onTypeChange={setType}
          onSportChange={setSportId}
          onCoachChange={setCoachId}
        />
        <ExportButton params={{ report: 'batches', type, sportId, coachId }} />
      </div>

      <OccupancyBar
        batches={data?.batches ?? []}
        isLoading={isPending}
        isFiltered={isFiltered}
      />

      {!isPending && (
        <p className="text-sm text-muted-foreground">
          {data?.batches.length ?? 0} batch{data?.batches.length === 1 ? '' : 'es'}
        </p>
      )}
    </div>
  );
}