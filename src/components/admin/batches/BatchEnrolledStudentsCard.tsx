// src/components/admin/batches/BatchEnrolledStudentsCard.tsx
//
// Pure read-only display of students currently enrolled in this batch, for
// the batch detail page. BatchDetail.enrolledStudents = every Student with
// an active StudentBatch row for this batch (see getBatchService) -- no
// pagination on this sub-list, matches the backend's unpaginated response.
// No action callbacks -- batch/student reassignment is Student
// Management's TransferBatchAction, not this component's responsibility.
//
// user.status rendered as plain text rather than a status badge component
// -- no confirmed StudentStatusBadge (or equivalent) was available to
// import at time of writing. Swap in the real component here if/when
// confirmed.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import type { BatchDetail } from '@/frontend/types/batch';

interface BatchEnrolledStudentsCardProps {
  batch: BatchDetail;
}

export function BatchEnrolledStudentsCard({ batch }: BatchEnrolledStudentsCardProps) {
  const { enrolledStudents } = batch;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enrolled Students</CardTitle>
      </CardHeader>
      <CardContent>
        {enrolledStudents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No students currently enrolled.</p>
        ) : (
          <ul className="space-y-3">
            {enrolledStudents.map((student) => (
              <li key={student.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{student.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    @{student.user.username} · {student.phone}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Joined {format(parseISO(student.joiningDate), 'MMM d, yyyy')}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{student.user.status}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}