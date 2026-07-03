// src/components/admin/fees/FeesPagination.tsx
//
// Prev/next pagination control for the fees list, driven by the
// pagination object the backend returns (ListFeesResult.pagination).
// Owns its own loading state — mirrors CoachesPagination exactly.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import type { FeesPagination as FeesPaginationData } from '@/frontend/types/fee';

interface FeesPaginationProps {
  pagination: FeesPaginationData | undefined;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function FeesPagination({ pagination, isLoading, onPageChange }: FeesPaginationProps) {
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
        Page {page} of {totalPages} · {total} fee record{total === 1 ? '' : 's'}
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