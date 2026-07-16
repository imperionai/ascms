// src/components/public/landing/LandingPage.tsx
//
// Public landing page for anonymous visitors at "/". Scope locked per
// project decision: Hero, About, Sports (real data), Registration CTA,
// Contact. Coaches and Facilities sections deliberately omitted — no
// public API backs either, and settings (club_name/phone/email/address)
// has no working backend (GET /api/admin/settings is a 501 stub), so
// contact details below are hardcoded placeholders — replace with real
// values before shipping.
//
// "Sports We Train" section below is a decorative showcase using original
// inline SVG illustrations (badminton/cricket/swimming/karate) — separate
// from the real, API-driven "Sports We Offer" grid further down, since
// the actual sports in the database (test_sport, test_sport1, etc.) don't
// necessarily map to these four categories.

'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { cn } from '@/frontend/utils/cn';
import { usePublicSports } from '@/hooks/usePublicSports';
import Logo from '@/components/shared/Logo';

// ─────────────────────────────────────────────────────────────────────────
// Placeholder club contact info — settings backend is an unimplemented
// stub (GET /api/admin/settings returns 501), so this is hardcoded per
// the confirmed 5.9D scope. Replace with real values.
// ─────────────────────────────────────────────────────────────────────────
const CLUB_NAME = 'Arjuna Sports Club';
const CLUB_ADDRESS = '123 Sports Complex Road, Bengaluru, Karnataka — 560001';
const CLUB_PHONE = '+91 98765 43210';
const CLUB_EMAIL = 'info@arjunasportsclub.com';

// ─────────────────────────────────────────────────────────────────────────
// Sport showcase icons — original flat-line SVG illustrations, no
// external assets or copyrighted imagery.
// ─────────────────────────────────────────────────────────────────────────

function BadmintonIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="46" cy="14" r="4" fill="currentColor" />
      <path d="M42 18 L34 30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="30" cy="34" rx="10" ry="13" transform="rotate(-30 30 34)" stroke="currentColor" strokeWidth="3" />
      <path d="M22 44 L14 56" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="14" cy="60" r="3" fill="currentColor" />
    </svg>
  );
}

function CricketIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 50 L40 24" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <rect x="38" y="14" width="8" height="14" rx="2" transform="rotate(45 42 21)" fill="currentColor" />
      <circle cx="50" cy="14" r="5" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function SwimmingIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="46" cy="16" r="4" fill="currentColor" />
      <path d="M18 28 Q30 18 40 26" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path
        d="M8 42 Q14 36 20 42 Q26 48 32 42 Q38 36 44 42 Q50 48 56 42"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M8 50 Q14 44 20 50 Q26 56 32 50 Q38 44 44 50 Q50 56 56 50"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.5"
      />
    </svg>
  );
}

function KarateIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="12" r="5" fill="currentColor" />
      <path d="M32 17 L32 34" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 22 L14 30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 22 L48 14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 34 L20 54" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 34 L44 50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

const SPORT_SHOWCASE = [
  { name: 'Badminton', Icon: BadmintonIcon, bg: 'bg-violet-100', fg: 'text-violet-600' },
  { name: 'Cricket', Icon: CricketIcon, bg: 'bg-emerald-100', fg: 'text-emerald-600' },
  { name: 'Swimming', Icon: SwimmingIcon, bg: 'bg-sky-100', fg: 'text-sky-600' },
  { name: 'Karate', Icon: KarateIcon, bg: 'bg-amber-100', fg: 'text-amber-600' },
] as const;

export function LandingPage() {
  const { data: sports, isPending: isLoadingSports } = usePublicSports();

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Logo width={72} height={46} className="h-9 w-auto" />
            <span className="text-sm font-semibold text-foreground">{CLUB_NAME}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
              Login
            </Link>
            <Link href="/register" className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}>
              Register
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">
          Sports · Spirit · Life
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
          Join {CLUB_NAME} and train under experienced coaches across a range of sports.
          Register today and start your journey.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/register" className={cn(buttonVariants({ variant: 'default', size: 'lg' }))}>
            Register Now
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
            Login
          </Link>
        </div>
      </section>

      {/* ── Sports We Train (decorative showcase) ──────────────────── */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-5xl px-4 py-12">
          <h2 className="text-center text-xl font-semibold text-foreground">
            Sports We Train
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {SPORT_SHOWCASE.map(({ name, Icon, bg, fg }) => (
              <div key={name} className="flex flex-col items-center gap-3 text-center">
                <div
                  className={cn(
                    'flex h-20 w-20 items-center justify-center rounded-full transition-transform hover:scale-105',
                    bg,
                    fg,
                  )}
                >
                  <Icon />
                </div>
                <p className="text-sm font-medium text-foreground">{name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About ───────────────────────────────────────────────────── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-12">
          <h2 className="text-xl font-semibold text-foreground">About the Club</h2>
          <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
            {CLUB_NAME} is dedicated to developing athletic skill, discipline, and
            sportsmanship in students of all ages. Our coaches track attendance, technique,
            fitness, and discipline for every student, so progress is always visible.
          </p>
        </div>
      </section>

      {/* ── Sports ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-xl font-semibold text-foreground">Sports We Offer</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {isLoadingSports ? (
            Array.from({ length: 4 }, (_, i) => (
              <Card key={i} size="sm">
                <CardContent className="h-16 animate-pulse bg-muted" />
              </Card>
            ))
          ) : sports && sports.length > 0 ? (
            sports.map((sport) => (
              <Card key={sport.id} size="sm">
                <CardHeader>
                  <CardTitle>{sport.name}</CardTitle>
                </CardHeader>
              </Card>
            ))
          ) : (
            <p className="col-span-full text-sm text-muted-foreground">
              No sports are currently available.
            </p>
          )}
        </div>
      </section>

      {/* ── Registration CTA ────────────────────────────────────────── */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-5xl px-4 py-12 text-center">
          <h2 className="text-xl font-semibold text-foreground">Ready to Join?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Submit your registration and an administrator will review it shortly.
          </p>
          <div className="mt-6">
            <Link href="/register" className={cn(buttonVariants({ variant: 'default', size: 'lg' }))}>
              Register Now
            </Link>
          </div>
        </div>
      </section>

      {/* ── Contact ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-xl font-semibold text-foreground">Contact Us</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{CLUB_ADDRESS}</p>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{CLUB_PHONE}</p>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{CLUB_EMAIL}</p>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-card py-6">
        <p className="text-center text-xs text-muted-foreground">
          {CLUB_NAME} · Sports | Spirit | Life
        </p>
      </footer>
    </div>
  );
}