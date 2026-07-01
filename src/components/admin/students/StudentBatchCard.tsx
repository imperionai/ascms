// src/components/admin/students/StudentBatchCard.tsx
//
// Pure read-only display of current batch assignment + batch history for
// the student detail page. No action callbacks — Transfer is composed
// around this component by the page in Batch 5.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { StudentDetail } from '@/frontend/types/student';

interface StudentBatchCardProps {
  student: StudentDetail;
}

export function StudentBatchCard({ student }: StudentBatchCardProps) {
  const { currentBatch, batchHistory } = student;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Batch Assignment</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentBatch ? (
          <div>
            <p className="text-sm font-medium text-foreground">{currentBatch.name}</p>
            <p className="text-xs text-muted-foreground">
              {currentBatch.sport.name} · Joined{' '}
              {format(parseISO(currentBatch.joinedAt), 'MMM d, yyyy')}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No active batch assignment.</p>
        )}

        {batchHistory.length > 0 && (
          <>
            <Separator />
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Batch History
              </h4>
              <ul className="space-y-2">
                {batchHistory.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="text-foreground">
                      {entry.name}{' '}
                      <span className="text-muted-foreground">· {entry.sport.name}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(parseISO(entry.joinedAt), 'MMM d, yyyy')}
                      {' – '}
                      {entry.leftAt ? format(parseISO(entry.leftAt), 'MMM d, yyyy') : 'present'}
                    </p>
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