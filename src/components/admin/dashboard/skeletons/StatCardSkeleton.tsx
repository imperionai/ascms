// src/components/admin/dashboard/skeletons/StatCardSkeleton.tsx
//
// Loading placeholder matching StatCard's layout so the page doesn't
// jump when real data arrives.

import { Skeleton } from '@/components/shared/Skeleton';

export function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-7 w-16" />
      <Skeleton className="mt-2 h-3 w-20" />
    </div>
  );
}