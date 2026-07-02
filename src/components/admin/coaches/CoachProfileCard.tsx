// src/components/admin/coaches/CoachProfileCard.tsx
//
// Pure read-only profile display for the coach detail page. No action
// callbacks -- the page composes Edit/Status/Reset Password behavior
// around this component in later batches, same convention as
// StudentProfileCard.
//
// No Avatar gender prop -- CoachDetail has no gender field (coaches are
// not registered via the student registration flow and are not subject to
// the MALE/FEMALE avatar rule in FINAL_REQUIREMENTS_v1.0). Avatar falls
// back to its default (non-gendered) styling based on initials only.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent, CardAction } from '@/components/ui/card';
import { Avatar } from '@/components/shared/Avatar';
import { CoachStatusBadge } from './CoachStatusBadge';
import type { CoachDetail } from '@/frontend/types/coach';

interface CoachProfileCardProps {
  coach: CoachDetail;
}

export function CoachProfileCard({ coach }: CoachProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar name={coach.fullName} size="lg" />
          <div className="min-w-0">
            <CardTitle>{coach.fullName}</CardTitle>
            <p className="truncate text-sm text-muted-foreground">@{coach.user.username}</p>
          </div>
        </div>
        <CardAction>
          <CoachStatusBadge status={coach.user.status} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Phone" value={coach.phone} />
          <Field label="Specialization" value={coach.specialization ?? '—'} />
          <Field label="Joined" value={format(parseISO(coach.joiningDate), 'MMM d, yyyy')} />
          <Field label="Active Batches" value={String(coach.batches.filter((b) => b.isActive).length)} />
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
