// src/components/coach/performance/CoachPerformancePageContent.tsx
//
// Owner of the coach Performance page's layout. For now (Batch 7a) this
// only renders the Record Evaluation action -- the evaluation history
// table is added here in Batch 7b, following the same
// header-row-plus-table-below layout as CoachStudentsPageContent.

'use client';

import { RecordPerformanceAction } from './RecordPerformanceAction';

export function CoachPerformancePageContent() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <RecordPerformanceAction />
      </div>

      {/* Evaluation history table added in Batch 7b */}
    </div>
  );
}