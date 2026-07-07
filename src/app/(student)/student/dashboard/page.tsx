import type { Metadata } from 'next';
import { StudentDashboardPageContent } from '@/components/student/dashboard/StudentDashboardPageContent';

export const metadata: Metadata = {
  title: 'Student Dashboard',
};

export default function StudentDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Student Dashboard</h2>
      <StudentDashboardPageContent />
    </div>
  );
}
