// src/components/admin/receipts/ReceiptsPagination.tsx
//
// Prev/next pagination control for the receipts list. Structurally
// identical to FeesPagination/PaymentsPagination, retyped against
// ReceiptsPagination.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/shared/Skeleton';
import type { ReceiptsPagination as ReceiptsPaginationData } from '@/frontend/types/receipt';

interface ReceiptsPaginationProps {
  pagination: ReceiptsPaginationData | undefined;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function ReceiptsPagination({
  pagination,
  isLoading,
  onPageChange,
}: ReceiptsPaginationProps) {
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
        Page {page} of {totalPages} · {total} receipt{total === 1 ? '' : 's'}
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