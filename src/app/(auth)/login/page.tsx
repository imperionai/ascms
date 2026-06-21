// src/app/(auth)/login/page.tsx
// Unified login page — implementation in Phase 1.2

import LoginForm from '@/components/auth/LoginForm'
import Logo from '@/components/shared/Logo'

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-6 p-8">
        <div className="flex justify-center">
          <Logo width={150} height={75} />
        </div>
        <h1 className="text-2xl font-bold text-center">Arjuna Sports Club</h1>
        <LoginForm />
      </div>
    </main>
  )
}