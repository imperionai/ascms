// src/app/(admin)/fees/page.tsx
//
// Admin Fees page. Mirrors src/app/(admin)/students/page.tsx exactly —
// space-y-4, single h2, no descriptive paragraph, per the locked admin
// page layout standard.
//
// Path confirmed via `Get-ChildItem -Recurse -Path src\app -Filter
// "page.tsx"` — (admin) route group holds Students/Coaches/Batches/
// Sports/Dashboard, so Fees belongs alongside them.

import type { Metadata } from 'next';
import { FeesPageContent } from '@/components/admin/fees/FeesPageContent';

export const metadata: Metadata = {
  title: 'Fees | ASCMS',
};

export default function FeesPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Fees</h2>
      <FeesPageContent />
    </div>
  );
}