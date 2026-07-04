// src/components/reports/charts/OccupancyBar.tsx
//
// Horizontal occupancy bar list for the Batch Report -- one row per batch,
// showing current/max enrollment as a filled bar plus the numeric %.
// Used only by BatchReportView.
//
// Only CSS var tokens confirmed to exist in globals.css are used here
// (--primary, --border, --muted-foreground, --destructive, --foreground,
// --card) -- same discipline as RevenueChart/RevenueTrendChart. No new
// token (e.g. an unconfirmed "warning" color) is introduced for the
// near-capacity state -- --destructive is reused instead, since it's
// already an established token in this codebase (see BatchesPageContent's
// error state: border-destructive/50, bg-destructive/5).
//
// occupancy is taken directly from BatchReportRow.occupancy (already
// computed server-side by report.service.ts, including its divide-by-zero
// guard) -- this component does not recompute the percentage itself.

import { cn } from '@/frontend/utils/cn';
import { formatCurrency } from '@/frontend/utils/currency';
import { Skeleton } from '@/components/shared/Skeleton';

/**
 * Structural shape accepted by this component -- deliberately narrower than
 * the full BatchReportRow import, since only these fields are displayed.
 */
export interface OccupancyBarItem {
  id: number;
  name: string;
  sport: string;
  coach: string;
  currentCount: number;
  maxCapacity: number;
  occupancy: number;
  monthlyFee: string;
  isActive: boolean;
}

interface OccupancyBarProps {
  batches: OccupancyBarItem[];
  isLoading?: boolean;
  isFiltered: boolean;
  className?: string;
}

/** Occupancy at or above this threshold is called out as near-capacity. */
const HIGH_OCCUPANCY_THRESHOLD = 90;

const SKELETON_ROW_COUNT = 6;

export function OccupancyBar({ batches, isLoading = false, isFiltered, className }: OccupancyBarProps) {
  if (isLoading) {
    return (
      <div className={cn('space-y-3 rounded-lg border border-border bg-card p-4', className)}>
        {Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className={cn('rounded-lg border border-border bg-card p-6 text-center', className)}>
        <p className="text-sm text-muted-foreground">
          {isFiltered ? 'No batches match your filters.' : 'No batches yet.'}
        </p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4 rounded-lg border border-border bg-card p-4', className)}>
      {batches.map((batch) => {
        const isHigh = batch.occupancy >= HIGH_OCCUPANCY_THRESHOLD;

        return (
          <div key={batch.id} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-medium text-foreground">{batch.name}</span>
                <span className="text-xs text-muted-foreground">
                  {batch.sport} · {batch.coach}
                </span>
                {!batch.isActive && (
                  <span className="text-xs text-muted-foreground">(inactive)</span>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{formatCurrency(batch.monthlyFee)}/mo</span>
                <span
                  className={cn(
                    'font-medium',
                    isHigh ? 'text-destructive' : 'text-foreground',
                  )}
                >
                  {batch.currentCount}/{batch.maxCapacity} ({batch.occupancy}%)
                </span>
              </div>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-border"
              role="progressbar"
              aria-valuenow={batch.occupancy}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${batch.name} occupancy`}
            >
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  isHigh ? 'bg-destructive' : 'bg-primary',
                )}
                style={{ width: `${Math.min(batch.occupancy, 100)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}