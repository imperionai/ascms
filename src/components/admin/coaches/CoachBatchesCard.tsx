// src/components/admin/coaches/CoachBatchesCard.tsx
//
// Pure read-only display of batches currently assigned to this coach, for
// the coach detail page. Unlike StudentBatchCard, there is no history
// distinction here -- coaches don't have a "past batch" concept like
// StudentBatch.leftAt. CoachDetail.batches is simply every Batch row where
// Batch.coachId points to this coach, active or not (Batch.isActive is
// shown per-row instead). No action callbacks -- batch reassignment is
// Batch Management's responsibility in a later phase, not Coach
// Management's.

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { CoachDetail } from '@/frontend/types/coach';

interface CoachBatchesCardProps {
  coach: CoachDetail;
}

export function CoachBatchesCard({ coach }: CoachBatchesCardProps) {
  const { batches } = coach;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assigned Batches</CardTitle>
      </CardHeader>
      <CardContent>
        {batches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No batches assigned.</p>
        ) : (
          <ul className="space-y-3">
            {batches.map((batch) => (
              <li key={batch.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{batch.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {batch.sport.name} · {batch.schedule}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ₹{batch.monthlyFee} / month
                  </p>
                </div>
                <Badge variant={batch.isActive ? 'default' : 'secondary'} className="shrink-0">
                  {batch.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
