// src/components/admin/dashboard/skeletons/DashboardSectionSkeleton.tsx
//
// Loading placeholder for a full DashboardSection — title bar plus N
// StatCardSkeletons in the same responsive grid as the real section.

import { Skeleton } from '@/components/shared/Skeleton';
import { StatCardSkeleton } from './StatCardSkeleton';

interface DashboardSectionSkeletonProps {
  /** Number of stat card placeholders to render — match the real section's count. */
  count?: number;
}

export function DashboardSectionSkeleton({ count = 4 }: DashboardSectionSkeletonProps) {
  return (
    <section className="space-y-3">
      <Skeleton className="h-4 w-32" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}