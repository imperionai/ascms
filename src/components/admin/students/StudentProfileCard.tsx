// src/components/admin/students/StudentProfileCard.tsx
//
// Pure read-only profile display for the student detail page. No action
// callbacks — the page composes Edit behavior around this component in
// Batch 5 rather than this component exposing hooks for it.

import { format, parseISO } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent, CardAction } from '@/components/ui/card';
import { Avatar } from '@/components/shared/Avatar';
import { StudentStatusBadge } from './StudentStatusBadge';
import type { StudentDetail } from '@/frontend/types/student';

interface StudentProfileCardProps {
  student: StudentDetail;
}

export function StudentProfileCard({ student }: StudentProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar gender={student.gender} name={student.fullName} size="lg" />
          <div className="min-w-0">
            <CardTitle>{student.fullName}</CardTitle>
            <p className="truncate text-sm text-muted-foreground">@{student.user.username}</p>
          </div>
        </div>
        <CardAction>
          <StudentStatusBadge status={student.user.status} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Phone" value={student.phone} />
          <Field label="Gender" value={student.gender === 'MALE' ? 'Male' : 'Female'} />
          <Field label="Address" value={student.address ?? '—'} />
          <Field label="Joined" value={format(parseISO(student.joiningDate), 'MMM d, yyyy')} />
          <Field label="Guardian Name" value={student.guardianName ?? '—'} />
          <Field label="Guardian Phone" value={student.guardianPhone ?? '—'} />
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