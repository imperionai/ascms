// src/components/coach/dashboard/StudentsPerBatchCard.tsx
//
// Displays the "Students Per Batch" breakdown as a simple list rather than
// stat cards -- variable-length data doesn't fit the fixed 4-column stat
// grid used by DashboardSection's default gridClassName.

import type { StudentsPerBatchEntry } from '@/frontend/utils/coachDashboardStats';

interface StudentsPerBatchCardProps {
  entries: StudentsPerBatchEntry[];
}

export function StudentsPerBatchCard({ entries }: StudentsPerBatchCardProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">No batches assigned yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <ul className="divide-y divide-border">
        {entries.map((entry) => (
          <li key={entry.batchId} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
            <span className="text-sm text-foreground">{entry.batchName}</span>
            <span className="text-sm font-medium text-muted-foreground">
              {entry.count} {entry.count === 1 ? 'student' : 'students'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}