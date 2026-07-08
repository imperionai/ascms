// src/app/(coach)/coach/performance/page.tsx
//
// Server component -- kept thin specifically to preserve the metadata
// export (not allowed in client components). All data-fetching lives in
// CoachPerformancePageContent. Mirrors src/app/(coach)/coach/students/page.tsx.

import type { Metadata } from 'next';
import { CoachPerformancePageContent } from '@/components/coach/performance/CoachPerformancePageContent';

export const metadata: Metadata = {
  title: 'Student Performance',
};

export default function CoachPerformancePage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Student Performance</h2>
      <CoachPerformancePageContent />
    </div>
  );
}