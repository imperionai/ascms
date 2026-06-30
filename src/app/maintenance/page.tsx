import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Under Maintenance',
};

export default function MaintenancePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary">
        <span className="text-3xl font-black text-primary-foreground">ASC</span>
      </div>

      <div className="mt-8 space-y-3">
        <h1 className="text-2xl font-bold text-foreground">
          We're under maintenance
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Arjuna Sports Club Management System is temporarily unavailable for scheduled
          maintenance. Please check back shortly.
        </p>
      </div>

      <div className="mt-8 rounded-lg border border-border bg-card px-6 py-4">
        <p className="text-xs text-muted-foreground">
          If you're an administrator,{' '}
          <a href="/login" className="font-medium text-primary underline-offset-2 hover:underline">
            sign in here
          </a>{' '}
          to access the admin portal.
        </p>
      </div>

      <p className="mt-12 text-xs text-muted-foreground">
        Arjuna Sports Club · Sports | Spirit | Life
      </p>
    </div>
  );
}
