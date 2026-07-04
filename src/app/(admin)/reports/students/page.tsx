// src/app/(admin)/reports/students/page.tsx
//
// Student Report route. Built from the established admin page convention
// (Metadata export, space-y-4 container, single h2 heading, no descriptive
// paragraph, no extra layout wrappers) -- same shape as
// reports/financial/page.tsx.

import type { Metadata } from 'next';
import { StudentReportView } from '@/components/reports/StudentReportView';

export const metadata: Metadata = {
  title: 'Student Report | ASCMS Admin',
};

export default function StudentReportPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">Student Report</h2>
      <StudentReportView />
    </div>
  );
}