// src/app/(admin)/sports/page.tsx

import type { Metadata } from 'next'
import { SportsPageContent } from '@/components/admin/sports/SportsPageContent'

export const metadata: Metadata = {
  title: 'Sports',
}

export default function AdminSportsPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-foreground">Sports</h2>
      <SportsPageContent />
    </div>
  )
}