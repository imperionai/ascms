// src/components/admin/registrations/RegistrationTableRow.tsx

import { format, parseISO } from 'date-fns'
import { TableRow, TableCell } from '@/components/ui/table'
import { RegistrationStatusBadge } from './RegistrationStatusBadge'
import { ApproveRegistrationAction } from './ApproveRegistrationAction'
import { RejectRegistrationAction } from './RejectRegistrationAction'
import type { RegistrationListItem } from '@/frontend/types/registration'

interface RegistrationTableRowProps {
  registration: RegistrationListItem
}

export function RegistrationTableRow({ registration }: RegistrationTableRowProps) {
  const isPending = registration.status === 'PENDING'

  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {registration.fullName}
      </TableCell>
      <TableCell className="text-sm text-foreground">{registration.username}</TableCell>
      <TableCell className="text-sm text-foreground">{registration.phone}</TableCell>
      <TableCell className="text-sm text-foreground">
        <div className="space-y-0.5">
          {registration.selectedBatches.map((sb) => (
            <p key={sb.batch.id}>
              {sb.batch.sport.name} → {sb.batch.name}
            </p>
          ))}
        </div>
      </TableCell>
      <TableCell>
        <RegistrationStatusBadge status={registration.status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(registration.createdAt), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        {isPending ? (
          <div className="flex gap-2">
            <ApproveRegistrationAction
              registrationId={registration.id}
              fullName={registration.fullName}
              selectedBatches={registration.selectedBatches}
            />
            <RejectRegistrationAction
              registrationId={registration.id}
              fullName={registration.fullName}
            />
          </div>
        ) : registration.status === 'REJECTED' && registration.rejectionReason ? (
          <span className="text-xs text-muted-foreground line-clamp-1">
            {registration.rejectionReason}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  )
}