// src/components/admin/dashboard/DashboardSection.tsx
//
// Groups a set of StatCards under a titled section with the shared
// responsive grid. Used for Students / Coaches / Sports / Batches /
// Fees / Payments / Receipts groupings on the dashboard page.

import { type ReactNode } from 'react';
import { cn } from '@/frontend/utils/cn';

interface DashboardSectionProps {
  title: string;
  children: ReactNode;
  className?: string;
  /**
   * Overrides the default 4-column stat grid. Used by sections whose
   * children are wider than a StatCard — e.g. the Top Lists section,
   * which uses a 2-column grid instead. Defaults to the original
   * stat-card grid so existing callers are unaffected.
   */
  gridClassName?: string;
}

const DEFAULT_GRID_CLASSNAME = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4';

export function DashboardSection({ title, children, className, gridClassName }: DashboardSectionProps) {
  return (
    <section className={cn('space-y-3', className)}>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className={gridClassName ?? DEFAULT_GRID_CLASSNAME}>
        {children}
      </div>
    </section>
  );
}