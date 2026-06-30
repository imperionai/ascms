'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/frontend/auth/context';
import { PageLoader } from '@/components/shared/PageLoader';

/**
 * The root "/" route.
 *
 * - While session is being restored: show PageLoader.
 * - Authenticated: redirect to the correct portal dashboard.
 * - Not authenticated: redirect to /login.
 */
export default function RootPage() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }

    switch (user.role) {
      case 'ADMIN':
        router.replace('/dashboard');
        break;
      case 'COACH':
        router.replace('/coach/dashboard');
        break;
      case 'STUDENT':
        router.replace('/student/dashboard');
        break;
    }
  }, [isLoading, isAuthenticated, user, router]);

  return <PageLoader />;
}
