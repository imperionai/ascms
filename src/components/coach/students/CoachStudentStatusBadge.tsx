// src/components/coach/students/CoachStudentStatusBadge.tsx
//
// Maps a student's user status to the shared Badge's variant + label, for
// the Coach Portal's read-only student list. Deliberately a separate
// component from any admin-side student status badge -- same STATUS_CONFIG
// shape as CoachStatusBadge, kept scoped to this portal.

import { Badge } from '@/components/ui/badge';
import type { CoachPortalStudentStatus } from '@/frontend/types/coachPortal';

interface CoachStudentStatusBadgeProps {
  status: CoachPortalStudentStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<CoachPortalStudentStatus, StatusConfigEntry> = {
  ACTIVE: { label: 'Active', variant: 'default' },
  INACTIVE: { label: 'Inactive', variant: 'secondary' },
  SUSPENDED: { label: 'Suspended', variant: 'destructive' },
};

export function CoachStudentStatusBadge({ status, className }: CoachStudentStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}