import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';
import Logo from '@/components/shared/Logo';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* ------------------------------------------------------------------ */}
      {/* Left panel — club branding (hidden on mobile) */}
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
          {/* Club logo */}
          <div className="flex items-center justify-center rounded-2xl bg-white p-4 shadow-lg">
            <Logo width={140} height={90} className="h-auto w-32" />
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
      {/* Right panel — login form over a full-bleed action photo.
          bg-position differs by breakpoint (mobile shows more of the
          image's right side, where the player is, since a narrow cover
          crop centers on the middle by default and cuts him off) --
          Tailwind arbitrary bg-position classes support this per-
          breakpoint; a plain inline style could not. */}
      {/* ------------------------------------------------------------------ */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[url('/images/login-player-court.png')] bg-cover bg-no-repeat bg-[position:75%_20%] px-6 py-12 sm:px-10 lg:bg-[position:center_25%] lg:px-16">
        {/* Very light overlay -- just enough to unify the panel, photo
            stays clearly visible */}
        <div className="absolute inset-0 bg-background/20" aria-hidden="true" />

        {/* Mostly-transparent card behind the form -- photo shows through,
            backdrop-blur keeps text legible without a solid block */}
        <div className="relative z-10 w-full max-w-sm rounded-2xl border border-white/20 bg-background/30 p-6 shadow-lg sm:p-8">
          {/* Mobile: show logo above form */}
          <div className="mb-8 flex flex-col items-center gap-3 md:hidden">
            <Logo width={100} height={64} className="h-auto w-24" />
            <p className="text-base font-semibold text-white drop-shadow">Arjuna Sports Club</p>
          </div>

          {/* Heading */}
          <div className="mb-8 space-y-1">
            <h2 className="text-2xl font-bold text-white drop-shadow">Welcome back</h2>
            <p className="text-sm text-white/80 drop-shadow">
              Sign in to your account to continue
            </p>
          </div>

          <LoginForm />

          {/* Footer note */}
          <p className="mt-8 text-center text-xs text-white/70 drop-shadow">
            Having trouble signing in? Contact your administrator.
          </p>
        </div>
      </div>
    </div>
  );
}