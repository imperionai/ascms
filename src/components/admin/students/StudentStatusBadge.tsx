// src/components/admin/students/StudentStatusBadge.tsx
//
// Maps a student's user status to the shared Badge's variant + label.
// Centralized here so the list table, detail profile card, and (in Batch 5)
// the status-toggle confirm dialog all render status identically.

import { Badge } from '@/components/ui/badge';
import type { StudentStatus } from '@/frontend/types/student';

interface StudentStatusBadgeProps {
  status: StudentStatus;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary' | 'destructive';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<StudentStatus, StatusConfigEntry> = {
  ACTIVE: { label: 'Active', variant: 'default' },
  INACTIVE: { label: 'Inactive', variant: 'secondary' },
  SUSPENDED: { label: 'Suspended', variant: 'destructive' },
};

export function StudentStatusBadge({ status, className }: StudentStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}