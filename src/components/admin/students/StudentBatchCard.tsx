// src/components/admin/students/StudentBatchCard.tsx
//
// One card per active sport/batch assignment, each carrying its own
// Transfer and Deactivate actions. AssignBatchAction lives at the page
// level (StudentDetailPageContent), not here, since it adds a NEW
// assignment rather than acting on an existing row. Batch history stays
// permanently visible below, carrying deactivation reason + date.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { TransferBatchAction } from './TransferBatchAction';
import { DeactivateBatchAction } from './DeactivateBatchAction';
import type { StudentDetail } from '@/frontend/types/student';

interface StudentBatchCardProps {
  student: StudentDetail;
}

export function StudentBatchCard({ student }: StudentBatchCardProps) {
  const { activeBatches, batchHistory } = student;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Batch Assignments</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {activeBatches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active batch assignments.</p>
        ) : (
          <ul className="space-y-3">
            {activeBatches.map((entry) => (
              <li key={entry.id} className="rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{entry.batch.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.batch.sport.name} · Coach {entry.batch.coach.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Joined {format(parseISO(entry.joinedAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <Badge variant="default">Active</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <TransferBatchAction student={student} fromBatch={entry.batch} />
                  <DeactivateBatchAction studentId={student.id} batch={entry.batch} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {batchHistory.length > 0 && (
          <>
            <Separator />
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Batch History
              </h4>
              <ul className="space-y-3">
                {batchHistory.map((entry) => (
                  <li key={entry.id} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm text-foreground">{entry.batch.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.batch.sport.name} · Coach {entry.batch.coach.fullName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(entry.joinedAt), 'MMM d, yyyy')}
                          {' – '}
                          {entry.leftAt ? format(parseISO(entry.leftAt), 'MMM d, yyyy') : 'present'}
                        </p>
                      </div>
                      <Badge variant="secondary">Inactive</Badge>
                    </div>
                    {entry.deactivationReason && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Reason: {entry.deactivationReason}
                      </p>
                    )}
                    {entry.deactivatedAt && (
                      <p className="text-xs text-muted-foreground">
                        Deactivated {format(parseISO(entry.deactivatedAt), 'MMM d, yyyy')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}