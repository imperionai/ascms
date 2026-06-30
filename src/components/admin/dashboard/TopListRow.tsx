// src/components/admin/dashboard/TopListRow.tsx
//
// One row inside a TopListCard's <ul>. Covers all four lists' needs:
// rank + name (+ optional sub-label like username/sport) on the left,
// an optional value (+ value sub-label) on the right, and an optional
// full-width slot below for things that don't fit the label/value
// shape — specifically OccupancyBar for the Top Batches list.

import { type ReactNode } from 'react';
import { cn } from '@/frontend/utils/cn';

interface TopListRowProps {
  rank: number;
  /** Primary text, e.g. sport name, coach name, student name. */
  label: ReactNode;
  /** Secondary text under the label, e.g. sport for a batch, @username for a student. */
  subLabel?: ReactNode;
  /** Right-aligned metric, e.g. student count, or a <CurrencyValue>. */
  value?: ReactNode;
  /** Smaller text under the value, e.g. "students", "pending". */
  valueSubLabel?: ReactNode;
  /** Full-width content rendered below the row, e.g. <OccupancyBar />. */
  children?: ReactNode;
  className?: string;
}

export function TopListRow({
  rank,
  label,
  subLabel,
  value,
  valueSubLabel,
  children,
  className,
}: TopListRowProps) {
  return (
    <li className={cn('rounded-md px-2 py-2 transition-colors hover:bg-accent/50', className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
            {rank}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{label}</p>
            {subLabel && <p className="truncate text-xs text-muted-foreground">{subLabel}</p>}
          </div>
        </div>

        {value !== undefined && (
          <div className="shrink-0 text-right">
            <p className="text-sm font-medium text-foreground">{value}</p>
            {valueSubLabel && <p className="text-xs text-muted-foreground">{valueSubLabel}</p>}
          </div>
        )}
      </div>

      {children && <div className="mt-2 pl-9">{children}</div>}
    </li>
  );
}