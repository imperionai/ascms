// src/components/admin/batches/skeletons/BatchDetailSkeleton.tsx
//
// Whole-page loading placeholder for the batch detail page, swapped in by
// BatchDetailPageContent while useBatch() is pending. Mirrors
// CoachDetailSkeleton exactly -- same ring/bg-card/rounded-xl classes so
// the placeholder lines up pixel-for-pixel with the real Card component,
// and the same side-by-side grid to match the Profile + Enrolled Students
// layout planned for Batch 9.

import { Skeleton } from '@/components/shared/Skeleton';

export function BatchDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <Skeleton className="h-5 w-40" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}