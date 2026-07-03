// src/components/admin/batches/BatchStatusBadge.tsx
//
// Maps a batch's isActive boolean to the shared Badge's variant + label.
// Deliberately a separate component from CoachStatusBadge (not generalized
// into a shared component) -- same convention as keeping Coach and Student
// status badges separate. Unlike CoachStatusBadge, Batch.isActive is a
// plain boolean, not a 3-state enum -- only two entries in STATUS_CONFIG.

import { Badge } from '@/components/ui/badge';

interface BatchStatusBadgeProps {
  isActive: boolean;
  className?: string;
}

type BadgeVariant = 'default' | 'secondary';

interface StatusConfigEntry {
  label: string;
  variant: BadgeVariant;
}

const STATUS_CONFIG: Record<'true' | 'false', StatusConfigEntry> = {
  true: { label: 'Active', variant: 'default' },
  false: { label: 'Inactive', variant: 'secondary' },
};

export function BatchStatusBadge({ isActive, className }: BatchStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[isActive ? 'true' : 'false'];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}