// src/frontend/utils/coachDashboardStats.ts
//
// Pure client-side aggregation over the Coach Portal's student list.
// Deliberately NOT a new backend endpoint -- computes only the four
// statistics approved for the lightweight Coach Dashboard:
//   Total Students, Total Assigned Batches, Total Sports, Students Per Batch
// No revenue, fees, attendance, or occupancy data is derived here, since
// none of that exists in the /api/coach/students response. Performance
// data does exist (see GET /api/coach/performance, Phase 6.3) but is a
// separate dataset entirely -- it is not aggregated into these dashboard
// stats and has its own dedicated UI, not a summary card here.

import type { CoachPortalStudent } from '@/frontend/types/coachPortal';

export interface StudentsPerBatchEntry {
  batchId: number;
  batchName: string;
  count: number;
}

export interface CoachDashboardStats {
  totalStudents: number;
  totalBatches: number;
  totalSports: number;
  studentsPerBatch: StudentsPerBatchEntry[];
}

export function computeCoachDashboardStats(
  students: CoachPortalStudent[]
): CoachDashboardStats {
  const batchCounts = new Map<number, StudentsPerBatchEntry>();
  const sportIds = new Set<number>();

  for (const student of students) {
    sportIds.add(student.sport.id);

    const existing = batchCounts.get(student.batch.id);
    if (existing) {
      existing.count += 1;
    } else {
      batchCounts.set(student.batch.id, {
        batchId: student.batch.id,
        batchName: student.batch.name,
        count: 1,
      });
    }
  }

  const studentsPerBatch = Array.from(batchCounts.values()).sort((a, b) =>
    a.batchName.localeCompare(b.batchName)
  );

  return {
    totalStudents: students.length,
    totalBatches: batchCounts.size,
    totalSports: sportIds.size,
    studentsPerBatch,
  };
}
