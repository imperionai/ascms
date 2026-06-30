import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Dashboard</h2>
      <p className="text-sm text-muted-foreground">
        Admin dashboard — to be implemented in Phase 5.2.
      </p>
    </div>
  );
}
