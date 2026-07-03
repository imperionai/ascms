// src/app/(admin)/receipts/page.tsx
//
// Admin Receipts page. Mirrors src/app/(admin)/students/page.tsx,
// fees/page.tsx, and payments/page.tsx exactly — space-y-4, single h2,
// no descriptive paragraph, per the locked admin page layout standard.
//
// Path confirmed via `Get-ChildItem -Recurse -Path src\app -Filter
// "page.tsx"` in Phase 5.7A — (admin) route group holds Students/
// Coaches/Batches/Sports/Dashboard/Fees/Payments, so Receipts belongs
// alongside them.

import type { Metadata } from 'next';
import { ReceiptsPageContent } from '@/components/admin/receipts/ReceiptsPageContent';

export const metadata: Metadata = {
  title: 'Receipts | ASCMS',
};

export default function ReceiptsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Receipts</h2>
      <ReceiptsPageContent />
    </div>
  );
}