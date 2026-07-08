// src/app/(student)/student/performance/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching lives in
// StudentPerformancePageContent. Mirrors
// src/app/(student)/student/receipts/page.tsx.

import type { Metadata } from 'next';
import { StudentPerformancePageContent } from '@/components/student/performance/StudentPerformancePageContent';

export const metadata: Metadata = {
  title: 'My Performance',
};

export default function StudentPerformancePage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">My Performance</h2>
      <StudentPerformancePageContent />
    </div>
  );
}