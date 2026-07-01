// src/app/(admin)/students/[id]/page.tsx
//
// Server component — kept thin specifically to preserve the metadata
// export (not allowed in client components). Route param validation
// mirrors the pattern in src/app/api/admin/students/[id]/**/route.ts
// (idParamSchema: coerced int, positive) — an invalid id in the URL
// triggers Next's notFound() before any client-side fetch is attempted,
// rather than passing NaN down to useStudent().
//
// No dynamic per-student title: the access token lives in memory only
// (see src/frontend/auth/storage.ts), so this server component has no way
// to authenticate a server-side fetch for the student's name. Matches the
// static-title pattern already used by dashboard/page.tsx and
// students/page.tsx.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StudentDetailPageContent } from '@/components/admin/students/StudentDetailPageContent';

export const metadata: Metadata = {
  title: 'Student Details',
};

interface StudentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function StudentDetailPage({ params }: StudentDetailPageProps) {
  const { id } = await params;
  const studentId = Number(id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    notFound();
  }

  return <StudentDetailPageContent studentId={studentId} />;
}