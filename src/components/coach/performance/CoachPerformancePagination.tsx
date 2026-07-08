// src/components/coach/performance/CoachPerformancePagination.tsx
//
// Prev/next pagination control for the coach's own performance history,
// driven by ListPerformanceResult.pagination. Mirrors
// StudentsPagination.tsx exactly (same skeleton, same prev/next disabled
// logic, same "Page X of Y · N record(s)" copy) -- a new file rather than
// a shared generic component, since no generic pagination primitive
// exists yet to extend safely.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import type { PerformancePagination as PerformancePaginationData } from '@/frontend/types/performance';

interface CoachPerformancePaginationProps {
  pagination: PerformancePaginationData | undefined;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function CoachPerformancePagination({
  pagination,
  isLoading,
  onPageChange,
}: CoachPerformancePaginationProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-7 w-16" />
        </div>
      </div>
    );
  }

  if (!pagination || pagination.total === 0 || pagination.totalPages <= 1) return null;

  const { page, totalPages, total } = pagination;

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages} · {total} evaluation{total === 1 ? '' : 's'}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft /> Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}