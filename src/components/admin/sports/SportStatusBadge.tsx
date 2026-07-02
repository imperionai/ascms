// src/components/admin/sports/SportStatusBadge.tsx

import { Badge } from '@/components/ui/badge'

interface SportStatusBadgeProps {
  isActive: boolean
  className?: string
}

type BadgeVariant = 'default' | 'secondary'

interface StatusConfigEntry {
  label: string
  variant: BadgeVariant
}

type SportActiveStatus = 'active' | 'inactive'

const STATUS_CONFIG: Record<SportActiveStatus, StatusConfigEntry> = {
  active: { label: 'Active', variant: 'default' },
  inactive: { label: 'Inactive', variant: 'secondary' },
}

export function SportStatusBadge({ isActive, className }: SportStatusBadgeProps) {
  const { label, variant } = STATUS_CONFIG[isActive ? 'active' : 'inactive']
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}