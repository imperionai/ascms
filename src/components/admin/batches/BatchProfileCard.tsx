// src/components/admin/batches/BatchProfileCard.tsx
//
// Read-only profile display for the batch detail page. No action
// callbacks -- the page composes Edit/Status behavior around this
// component in Batch 9, same convention as CoachProfileCard.
//
// No Avatar -- a batch isn't a person, unlike Coach/Student detail cards.
// monthlyFee is already a string (route-serialized) -- rendered directly
// with a currency prefix, no parsing needed.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent, CardAction } from '@/components/ui/card';
import { BatchStatusBadge } from './BatchStatusBadge';
import type { BatchDetail } from '@/frontend/types/batch';

interface BatchProfileCardProps {
  batch: BatchDetail;
}

export function BatchProfileCard({ batch }: BatchProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>{batch.name}</CardTitle>
          <p className="truncate text-sm text-muted-foreground">{batch.sport.name}</p>
        </div>
        <CardAction>
          <BatchStatusBadge isActive={batch.isActive} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Coach" value={batch.coach.fullName} />
          <Field label="Schedule" value={batch.schedule} />
          <Field label="Capacity" value={`${batch.currentCount}/${batch.maxCapacity}`} />
          <Field label="Monthly Fee" value={`₹${batch.monthlyFee}`} />
          <Field label="Sport Status" value={batch.sport.isActive ? 'Active' : 'Inactive'} />
          <Field label="Created" value={format(parseISO(batch.createdAt), 'MMM d, yyyy')} />
        </dl>
      </CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-foreground">{value}</dd>
    </div>
  );
}