// src/app/(admin)/reports/batches/page.tsx
//
// Batch Report route. Built from the established admin page convention
// (Metadata export, space-y-4 container, single h2 heading, no descriptive
// paragraph, no extra layout wrappers) -- same shape as
// reports/students/page.tsx.

import type { Metadata } from 'next';
import { BatchReportView } from '@/components/reports/BatchReportView';

export const metadata: Metadata = {
  title: 'Batch Report | ASCMS Admin',
};

export default function BatchReportPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Batch Report</h2>
      <BatchReportView />
    </div>
  );
}