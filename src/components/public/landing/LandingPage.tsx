// src/components/public/landing/LandingPage.tsx
//
// Public landing page for anonymous visitors at "/". Scope locked per
// project decision: Hero, About, Sports (real data), Registration CTA,
// Contact. Coaches and Facilities sections deliberately omitted — no
// public API backs either, and settings (club_name/phone/email/address)
// has no working backend (GET /api/admin/settings is a 501 stub), so
// contact details below are hardcoded placeholders — replace with real
// values before shipping.

'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { cn } from '@/frontend/utils/cn';
import { usePublicSports } from '@/hooks/usePublicSports';

// ─────────────────────────────────────────────────────────────────────────
// Placeholder club contact info — settings backend is an unimplemented
// stub (GET /api/admin/settings returns 501), so this is hardcoded per
// the confirmed 5.9D scope. Replace with real values.
// ─────────────────────────────────────────────────────────────────────────
const CLUB_NAME = 'Arjuna Sports Club';
const CLUB_ADDRESS = '123 Sports Complex Road, Bengaluru, Karnataka — 560001';
const CLUB_PHONE = '+91 98765 43210';
const CLUB_EMAIL = 'info@arjunasportsclub.com';

export function LandingPage() {
  const { data: sports, isPending: isLoadingSports } = usePublicSports();

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-primary-foreground">ASC</span>
            </div>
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

      {/* ── About ───────────────────────────────────────────────────── */}
      <section className="border-t border-border bg-card">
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