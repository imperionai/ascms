import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Dashboard',
};

export default function StudentDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Student Dashboard</h2>
      <p className="text-sm text-muted-foreground">
        Student portal — to be implemented in Phase 5.3.
      </p>
    </div>
  );
}
