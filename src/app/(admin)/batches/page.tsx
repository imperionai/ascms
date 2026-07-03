// src/app/(admin)/batches/page.tsx
//
// Batch Management list route. Built from the established admin page
// convention (Metadata export, space-y-4 container, single h2 heading, no
// descriptive paragraph, no extra layout wrappers) -- same shape as the
// existing admin pages in this project.

import type { Metadata } from 'next';
import { BatchesPageContent } from '@/components/admin/batches/BatchesPageContent';

export const metadata: Metadata = {
  title: 'Batches | ASCMS Admin',
};

export default function BatchesPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Batches</h2>
      <BatchesPageContent />
    </div>
  );
}