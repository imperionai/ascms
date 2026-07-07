// src/app/(admin)/registrations/page.tsx

import type { Metadata } from 'next'
import { RegistrationsPageContent } from '@/components/admin/registrations/RegistrationsPageContent'

export const metadata: Metadata = {
  title: 'Registrations',
}

export default function AdminRegistrationsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Registrations</h2>
      <RegistrationsPageContent />
    </div>
  )
}