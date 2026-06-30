// src/app/(admin)/dashboard/page.tsx
//
// Server component — kept thin specifically to preserve the metadata
// export (not allowed in client components). All actual data-fetching
// and interactive state lives in DashboardPageContent.

import type { Metadata } from 'next';
import { DashboardPageContent } from '@/components/admin/dashboard/DashboardPageContent';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Dashboard</h2>
      <DashboardPageContent />
    </div>
  );
}