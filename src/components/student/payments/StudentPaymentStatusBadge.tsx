// src/components/student/payments/StudentPaymentStatusBadge.tsx
//
// Maps a payment's status to the shared Badge's variant + label. Same
// STATUS_CONFIG shape as StudentFeeStatusBadge, scoped to this table.

import { Badge } from '@/components/ui/badge';
import type { PaymentStatus } from '@/frontend/types/student-fee';

interface StudentPaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<PaymentStatus, StatusConfigEntry> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  COMPLETED: { label: 'Completed', variant: 'default' },
  FAILED: { label: 'Failed', variant: 'destructive' },
  REFUNDED: { label: 'Refunded', variant: 'outline' },
};

export function StudentPaymentStatusBadge({ status, className }: StudentPaymentStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
