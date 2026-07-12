// src/components/admin/fees/FeeStatusBadge.tsx
//
// Maps a fee record's status to the shared Badge's variant + label.
// Scoped to Fee, not generalized into a shared status-badge component —
// same precedent as CoachStatusBadge being kept coach-scoped rather than
// merged with StudentStatusBadge.
//
// Only three Badge variants ('default' | 'secondary' | 'destructive')
// have been confirmed in use anywhere in this codebase, but FeeStatus has
// five values now (Phase 8.1 added PARTIAL). PARTIAL and WAIVED both
// reuse 'secondary' alongside PENDING — all three are still
// distinguishable by label text, but if a fourth Badge variant (e.g.
// 'outline') actually exists, PARTIAL should probably use it instead.
// Flagging rather than guessing at an unconfirmed variant.

import { Badge } from '@/components/ui/badge';
import type { FeeStatus } from '@/frontend/types/fee';

interface FeeStatusBadgeProps {
  status: FeeStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<FeeStatus, StatusConfigEntry> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  PARTIAL: { label: 'Partial', variant: 'secondary' },
  OVERDUE: { label: 'Overdue', variant: 'destructive' },
  PAID: { label: 'Paid', variant: 'default' },
  WAIVED: { label: 'Waived', variant: 'secondary' },
};

export function FeeStatusBadge({ status, className }: FeeStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}