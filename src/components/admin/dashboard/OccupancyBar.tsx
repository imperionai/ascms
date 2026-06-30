// src/components/admin/dashboard/OccupancyBar.tsx
//
// Small horizontal capacity bar: current/max enrollment plus a colored
// fill proportional to occupancy %. occupancy is pre-computed by the
// backend (BatchReportRow.occupancy / TopBatchOccupancy.occupancy) —
// this component never recalculates it, only renders it.

import { cn } from '@/frontend/utils/cn';

interface OccupancyBarProps {
  current: number;
  max: number;
  /** Occupancy percentage (0–100), as computed by the backend. */
  occupancy: number;
  className?: string;
}

// Color thresholds use only existing design tokens (destructive, primary,
// muted-foreground) — no new colors introduced. A batch at 90%+ capacity
// is flagged the same way overdue/destructive states are elsewhere.
function getFillColor(occupancy: number): string {
  if (occupancy >= 90) return 'bg-destructive';
  if (occupancy >= 70) return 'bg-primary';
  return 'bg-muted-foreground';
}

export function OccupancyBar({ current, max, occupancy, className }: OccupancyBarProps) {
  const clampedWidth = Math.min(100, Math.max(0, occupancy));

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {current}/{max} enrolled
        </span>
        <span>{occupancy}%</span>
      </div>
      <div
        className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={occupancy}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-all', getFillColor(occupancy))}
          style={{ width: `${clampedWidth}%` }}
        />
      </div>
    </div>
  );
}