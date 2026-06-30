// src/components/shared/Skeleton.tsx
//
// No reusable Skeleton existed in the project (checked src/components
// recursively, none found). This is a minimal generic primitive —
// dashboard-specific compositions live in components/admin/dashboard/skeletons/.

import { cn } from '@/frontend/utils/cn';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted', className)}
      aria-hidden="true"
    />
  );
}