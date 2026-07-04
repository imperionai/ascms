// src/app/(admin)/reports/receipts/page.tsx
//
// Receipt Report route. Built from the established admin page convention
// (Metadata export, space-y-4 container, single h2 heading, no descriptive
// paragraph, no extra layout wrappers) -- same shape as
// reports/payments/page.tsx.

import type { Metadata } from 'next';
import { ReceiptReportView } from '@/components/reports/ReceiptReportView';

export const metadata: Metadata = {
  title: 'Receipt Report | ASCMS Admin',
};

export default function ReceiptReportPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Receipt Report</h2>
      <ReceiptReportView />
    </div>
  );
}