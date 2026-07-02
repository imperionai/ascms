// src/components/admin/coaches/CoachStatusBadge.tsx
//
// Maps a coach's user status to the shared Badge's variant + label.
// Deliberately a separate component from StudentStatusBadge (not
// generalized into a shared UserStatusBadge) per Phase 5.4 approval --
// same STATUS_CONFIG shape, kept coach-scoped.

import { Badge } from '@/components/ui/badge';
import type { CoachStatus } from '@/frontend/types/coach';

interface CoachStatusBadgeProps {
  status: CoachStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<CoachStatus, StatusConfigEntry> = {
  ACTIVE: { label: 'Active', variant: 'default' },
  INACTIVE: { label: 'Inactive', variant: 'secondary' },
  SUSPENDED: { label: 'Suspended', variant: 'destructive' },
};

export function CoachStatusBadge({ status, className }: CoachStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
