// src/app/page.tsx
// Root route — redirects to login

import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/login')
}