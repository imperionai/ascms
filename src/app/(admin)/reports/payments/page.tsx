// src/app/(admin)/reports/payments/page.tsx
//
// Payment Report route. Built from the established admin page convention
// (Metadata export, space-y-4 container, single h2 heading, no descriptive
// paragraph, no extra layout wrappers) -- same shape as
// reports/batches/page.tsx. Distinct path from the existing /payments
// admin page (Payment Management, Phase 5.7B) -- this is /reports/payments,
// no route collision.

import type { Metadata } from 'next';
import { PaymentReportView } from '@/components/reports/PaymentReportView';

export const metadata: Metadata = {
  title: 'Payment Report | ASCMS Admin',
};

export default function PaymentReportPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Payment Report</h2>
      <PaymentReportView />
    </div>
  );
}