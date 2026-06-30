import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* ------------------------------------------------------------------ */}
      {/* Left panel — ASC branding (hidden on mobile) */}
      {/* ------------------------------------------------------------------ */}
      <div className="relative hidden flex-col items-center justify-center bg-primary p-12 md:flex md:w-1/2 lg:w-2/5">
        {/* Subtle geometric pattern overlay */}
        <div
          className="absolute inset-0 opacity-10"
          aria-hidden="true"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative z-10 flex flex-col items-center gap-8 text-center">
          {/* ASC Monogram */}
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <span className="text-4xl font-black tracking-tight text-white">ASC</span>
          </div>

          {/* Club name */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Arjuna Sports Club
            </h1>
            <p className="text-base font-medium text-white/80">Kingdom of Sports</p>
          </div>

          {/* Tagline pills */}
          <div className="flex flex-wrap justify-center gap-2">
            {['Sports', 'Spirit', 'Life'].map((word) => (
              <span
                key={word}
                className="rounded-full bg-white/15 px-4 py-1 text-sm font-medium text-white ring-1 ring-white/20"
              >
                {word}
              </span>
            ))}
          </div>

          {/* Divider */}
          <div className="h-px w-16 bg-white/30" />

          {/* Stats / social proof */}
          <div className="grid grid-cols-2 gap-6 text-center">
            <div>
              <p className="text-2xl font-bold text-white">1,000+</p>
              <p className="text-xs text-white/70">Active Members</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">Multiple</p>
              <p className="text-xs text-white/70">Sports & Batches</p>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Right panel — login form */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12 sm:px-10 lg:px-16">
        {/* Mobile: show logo above form */}
        <div className="mb-8 flex flex-col items-center gap-3 md:hidden">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
            <span className="text-xl font-black text-primary-foreground">ASC</span>
          </div>
          <p className="text-base font-semibold text-foreground">Arjuna Sports Club</p>
        </div>

        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="mb-8 space-y-1">
            <h2 className="text-2xl font-bold text-foreground">Welcome back</h2>
            <p className="text-sm text-muted-foreground">
              Sign in to your account to continue
            </p>
          </div>

          <LoginForm />

          {/* Footer note */}
          <p className="mt-8 text-center text-xs text-muted-foreground">
            Having trouble signing in? Contact your administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
