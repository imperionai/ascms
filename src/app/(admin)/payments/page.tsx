// src/app/(admin)/payments/page.tsx
//
// Admin Payments page. Mirrors src/app/(admin)/students/page.tsx and
// src/app/(admin)/fees/page.tsx exactly — space-y-4, single h2, no
// descriptive paragraph, per the locked admin page layout standard.
//
// Path confirmed via `Get-ChildItem -Recurse -Path src\app -Filter
// "page.tsx"` in Phase 5.7A — (admin) route group holds Students/
// Coaches/Batches/Sports/Dashboard/Fees, so Payments belongs alongside
// them.

import type { Metadata } from 'next';
import { PaymentsPageContent } from '@/components/admin/payments/PaymentsPageContent';

export const metadata: Metadata = {
  title: 'Payments | ASCMS',
};

export default function PaymentsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Payments</h2>
      <PaymentsPageContent />
    </div>
  );
}