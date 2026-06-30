// src/components/admin/dashboard/StatCard.tsx
//
// Generic presentational card used by every dashboard stat (student
// counts, coach counts, fee aggregates, etc). Purely a value renderer —
// no fetching, no loading state of its own (the parent section swaps in
// StatCardSkeleton while the dashboard query is pending).

import { type ReactNode } from 'react';
import { cn } from '@/frontend/utils/cn';

interface StatCardProps {
  /** Short label shown above the value, e.g. "Active Students". */
  label: string;
  /** The stat itself — a number, or a <CurrencyValue> for money. */
  value: ReactNode;
  /** Optional icon shown top-right (lucide-react icon element). */
  icon?: ReactNode;
  /** Optional secondary line below the value, e.g. "+12 this month". */
  subLabel?: string;
  className?: string;
}

export function StatCard({ label, value, icon, subLabel, className }: StatCardProps) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span className="shrink-0 text-muted-foreground" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
      {subLabel && <p className="mt-1 text-xs text-muted-foreground">{subLabel}</p>}
    </div>
  );
}