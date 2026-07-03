// src/components/admin/payments/PaymentStatusBadge.tsx
//
// Maps a payment's status to the shared Badge's variant + label.
// Scoped to Payment, not merged with FeeStatusBadge — same precedent as
// keeping CoachStatusBadge/StudentStatusBadge separate.
//
// Same caveat as FeeStatusBadge: only three confirmed Badge variants
// ('default' | 'secondary' | 'destructive') exist for a four-value enum.
// REFUNDED reuses 'secondary' (same as PENDING), distinguishable only by
// label text — revisit if a fourth variant is ever confirmed.

import { Badge } from '@/components/ui/badge';
import type { PaymentStatus } from '@/frontend/types/payment';

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<PaymentStatus, StatusConfigEntry> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  COMPLETED: { label: 'Completed', variant: 'default' },
  FAILED: { label: 'Failed', variant: 'destructive' },
  REFUNDED: { label: 'Refunded', variant: 'secondary' },
};

export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}