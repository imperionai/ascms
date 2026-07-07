// src/app/(coach)/coach/students/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching lives in
// CoachStudentsPageContent. Mirrors src/app/(admin)/coaches/page.tsx.

import type { Metadata } from 'next';
import { CoachStudentsPageContent } from '@/components/coach/students/CoachStudentsPageContent';

export const metadata: Metadata = {
  title: 'My Students',
};

export default function CoachStudentsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My Students</h2>
      <CoachStudentsPageContent />
    </div>
  );
}