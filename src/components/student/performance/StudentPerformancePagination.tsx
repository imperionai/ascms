// src/components/student/performance/StudentPerformancePagination.tsx
//
// Prev/next pagination control for the student's own performance history.
// Identical in behavior to CoachPerformancePagination -- deliberately not
// imported cross-portal, since coach.ts/student.ts, coachPortal.ts/
// studentPortal.ts, and every other layer in this codebase keeps admin/
// coach/student concerns in separate files even when the shapes overlap.
//
// Pagination exists here (unlike StudentFeesPageContent/
// StudentReceiptsPageContent, which have none) because evaluation history
// has no 3-month cap -- it is genuinely unbounded over a student's time in
// the club, unlike fees/receipts.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import type { PerformancePagination as PerformancePaginationData } from '@/frontend/types/performance';

interface StudentPerformancePaginationProps {
  pagination: PerformancePaginationData | undefined;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function StudentPerformancePagination({
  pagination,
  isLoading,
  onPageChange,
}: StudentPerformancePaginationProps) {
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