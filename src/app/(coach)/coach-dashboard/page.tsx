// src/app/(coach)/coach-dashboard/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching and
// aggregation lives in CoachDashboardPageContent.

import type { Metadata } from 'next';
import { CoachDashboardPageContent } from '@/components/coach/dashboard/CoachDashboardPageContent';

export const metadata: Metadata = {
  title: 'Coach Dashboard',
};

export default function CoachDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Coach Dashboard</h2>
      <CoachDashboardPageContent />
    </div>
  );
}