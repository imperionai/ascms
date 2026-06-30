import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Coach Dashboard',
};

export default function CoachDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Coach Dashboard</h2>
      <p className="text-sm text-muted-foreground">
        Coach portal — to be implemented in Phase 5.4.
      </p>
    </div>
  );
}
