// src/app/(admin)/students/page.tsx
//
// Server component — kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching and
// interactive state lives in StudentsPageContent. Mirrors
// src/app/(admin)/dashboard/page.tsx exactly.

import type { Metadata } from 'next';
import { StudentsPageContent } from '@/components/admin/students/StudentsPageContent';

export const metadata: Metadata = {
  title: 'Students',
};

export default function AdminStudentsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Students</h2>
      <StudentsPageContent />
    </div>
  );
}