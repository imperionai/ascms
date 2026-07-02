// src/app/(admin)/coaches/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching and
// interactive state lives in CoachesPageContent. Mirrors
// src/app/(admin)/students/page.tsx exactly.
import type { Metadata } from 'next';
import { CoachesPageContent } from '@/components/admin/coaches/CoachesPageContent';
export const metadata: Metadata = {
  title: 'Coaches',
};
export default function AdminCoachesPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Coaches</h2>
      <CoachesPageContent />
    </div>
  );
}
