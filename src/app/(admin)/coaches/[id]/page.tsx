// src/app/(admin)/coaches/[id]/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). Route param validation
// mirrors idParamSchema (coerced int, positive) -- an invalid id in the
// URL triggers Nexts notFound() before any client-side fetch is
// attempted, rather than passing NaN down to useCoach(). Mirrors
// src/app/(admin)/students/[id]/page.tsx exactly.
//
// No dynamic per-coach title: the access token lives in memory only (see
// src/frontend/auth/storage.ts), so this server component has no way to
// authenticate a server-side fetch for the coachs name. Matches the
// static-title pattern already used by students/[id]/page.tsx.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CoachDetailPageContent } from '@/components/admin/coaches/CoachDetailPageContent';
export const metadata: Metadata = {
  title: 'Coach Details',
};
interface CoachDetailPageProps {
  params: Promise<{ id: string }>;
}
export default async function CoachDetailPage({ params }: CoachDetailPageProps) {
  const { id } = await params;
  const coachId = Number(id);
  if (!Number.isInteger(coachId) || coachId <= 0) {
    notFound();
  }
  return <CoachDetailPageContent coachId={coachId} />;
}
