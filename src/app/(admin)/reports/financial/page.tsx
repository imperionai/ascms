// src/app/(admin)/reports/financial/page.tsx
//
// Financial Report route. Built from the established admin page convention
// (Metadata export, space-y-4 container, single h2 heading, no descriptive
// paragraph, no extra layout wrappers) -- same shape as batches/page.tsx.

import type { Metadata } from 'next';
import { FinancialReportView } from '@/components/reports/FinancialReportView';

export const metadata: Metadata = {
  title: 'Financial Report | ASCMS Admin',
};

export default function FinancialReportPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Financial Report</h2>
      <FinancialReportView />
    </div>
  );
}