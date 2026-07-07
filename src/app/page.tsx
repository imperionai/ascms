// src/app/page.tsx
//
// The root "/" route.
//
// - While session is being restored: show PageLoader.
// - Authenticated: redirect to the correct portal dashboard.
// - Not authenticated: render the public landing page (Phase 5.9D).
//
// '/' is listed in proxy.ts's PUBLIC_ROUTES (exact-match only — see the
// isPublicRoute fix in proxy.ts) so anonymous visitors reach this
// component at all.
//
// Uses the canonical ROLE_DASHBOARD mapping from frontend/auth/context.tsx
// (already used by LoginForm.tsx) instead of a separate hardcoded switch.

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ROLE_DASHBOARD } from '@/frontend/auth/context';
import { PageLoader } from '@/components/shared/PageLoader';
import { LandingPage } from '@/components/public/landing/LandingPage';

export default function RootPage() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) return; // anonymous visitor — render landing page, no redirect

    router.replace(ROLE_DASHBOARD[user.role]);
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading) return <PageLoader />;
  if (isAuthenticated && user) return <PageLoader />;

  return <LandingPage />;
}