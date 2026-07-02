// src/components/admin/sports/SportTableRow.tsx

import { format, parseISO } from 'date-fns'
import { TableRow, TableCell } from '@/components/ui/table'
import { SportStatusBadge } from './SportStatusBadge'
import { EditSportAction } from './EditSportAction'
import { SportStatusAction } from './SportStatusAction'
import type { SportListItem } from '@/frontend/types/sport'

interface SportTableRowProps {
  sport: SportListItem
}

export function SportTableRow({ sport }: SportTableRowProps) {
  return (
    <TableRow>
      <TableCell className="text-sm font-medium text-foreground">
        {sport.name}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {sport.description ? (
          <span className="line-clamp-1">{sport.description}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell>
        <SportStatusBadge isActive={sport.isActive} />
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {sport.batchCount} {sport.batchCount === 1 ? 'batch' : 'batches'}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {format(parseISO(sport.createdAt), 'MMM d, yyyy')}
      </TableCell>
      <TableCell>
        <div className="flex gap-2">
          <EditSportAction sport={sport} />
          <SportStatusAction sportId={sport.id} isActive={sport.isActive} />
        </div>
      </TableCell>
    </TableRow>
  )
}