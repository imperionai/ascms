'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './context';
import { ROLE_DASHBOARD } from './context';
import type { Role } from '@/frontend/types/auth';

/**
 * Redirects unauthenticated users to /login.
 * Use inside any page that requires authentication regardless of role.
 */
export function useRequireAuth() {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  return { isLoading, isAuthenticated };
}

/**
 * Redirects users to /login if not authenticated, or to their own portal
 * if they are authenticated but have the wrong role for the current portal.
 *
 * @param requiredRole The role that is allowed on this portal.
 */
export function useRoleGuard(requiredRole: Role) {
  const { isLoading, isAuthenticated, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }

    if (user.role !== requiredRole) {
      // Reuses the single source of truth for role→route mapping (context.tsx)
      // instead of maintaining a second, separately-drifting copy here.
      router.replace(ROLE_DASHBOARD[user.role]);
    }
  }, [isLoading, isAuthenticated, user, requiredRole, router]);

  const isAuthorized = !isLoading && isAuthenticated && user?.role === requiredRole;
  return { isLoading, isAuthorized };
}