// src/app/maintenance/page.tsx
// Maintenance mode page

import Logo from '@/components/shared/Logo'

export default function MaintenancePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4 p-8">
        <div className="flex justify-center">
          <Logo width={150} height={75} />
        </div>
        <h1 className="text-3xl font-bold">Under Maintenance</h1>
        <p className="text-muted-foreground max-w-md">
          Arjuna Sports Club Management System is currently undergoing scheduled maintenance.
          Please try again later.
        </p>
      </div>
    </main>
  )
}