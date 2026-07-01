// src/components/admin/students/StudentsPagination.tsx
//
// Prev/next pagination control for the students list, driven by the
// pagination object the backend returns (ListStudentsResult.pagination).
// Owns its own loading state (skeleton in place of the real controls) so
// the page layout height stays stable across fetches — same pattern as
// StudentsTable owning its own loading/empty states.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import type { StudentsPagination as StudentsPaginationData } from '@/frontend/types/student';

interface StudentsPaginationProps {
  pagination: StudentsPaginationData | undefined;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function StudentsPagination({ pagination, isLoading, onPageChange }: StudentsPaginationProps) {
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

  if (!pagination || pagination.total === 0) return null;

  const { page, totalPages, total } = pagination;

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages} · {total} student{total === 1 ? '' : 's'}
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