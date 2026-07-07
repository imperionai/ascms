// src/components/admin/registrations/RegistrationStatusBadge.tsx

import { Badge } from '@/components/ui/badge'
import type { RegistrationStatus } from '@/frontend/types/registration'

interface RegistrationStatusBadgeProps {
  status: RegistrationStatus
  className?: string
}

type BadgeVariant = 'default' | 'secondary' | 'destructive'

interface StatusConfigEntry {
  label: string
  variant: BadgeVariant
}

const STATUS_CONFIG: Record<RegistrationStatus, StatusConfigEntry> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  APPROVED: { label: 'Approved', variant: 'default' },
  REJECTED: { label: 'Rejected', variant: 'destructive' },
}

export function RegistrationStatusBadge({ status, className }: RegistrationStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[status]
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}