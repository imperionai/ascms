// src/components/student/fees/StudentFeeStatusBadge.tsx
//
// Maps a fee record's computed status to the shared Badge's variant +
// label. Status is already resolved server-side (OVERDUE derived from
// PENDING + dueDate < now) -- this component never re-derives it, only
// maps the given value to a visual. Same STATUS_CONFIG shape as
// CoachStudentStatusBadge, scoped to this portal.

import { Badge } from '@/components/ui/badge';
import type { FeeStatus } from '@/frontend/types/student-fee';

interface StudentFeeStatusBadgeProps {
  status: FeeStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<FeeStatus, StatusConfigEntry> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  PAID: { label: 'Paid', variant: 'default' },
  OVERDUE: { label: 'Overdue', variant: 'destructive' },
  WAIVED: { label: 'Waived', variant: 'outline' },
};

export function StudentFeeStatusBadge({ status, className }: StudentFeeStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
