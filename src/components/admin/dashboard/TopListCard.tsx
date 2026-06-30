// src/components/admin/dashboard/TopListCard.tsx
//
// Generic container for a ranked list widget (title + <ul> of rows).
// Handles loading (skeleton rows) and empty states itself so each of the
// four top-list components doesn't repeat that logic. Row content is
// passed as children — this component has no opinion on row shape.

import { type ReactNode } from 'react';
import { cn } from '@/frontend/utils/cn';
import { Skeleton } from '@/components/shared/Skeleton';

interface TopListCardProps {
  title: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
  /** Number of skeleton rows to show while loading. Defaults to 5. */
  skeletonRows?: number;
  children?: ReactNode;
  className?: string;
}

export function TopListCard({
  title,
  isLoading = false,
  isEmpty = false,
  emptyMessage = 'No data available.',
  skeletonRows = 5,
  children,
  className,
}: TopListCardProps) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-4', className)}>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>

      {isLoading ? (
        <ul className="space-y-3">
          {Array.from({ length: skeletonRows }, (_, i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </li>
          ))}
        </ul>
      ) : isEmpty ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <ul className="space-y-1">{children}</ul>
      )}
    </div>
  );
}