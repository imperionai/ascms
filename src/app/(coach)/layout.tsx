'use client';

import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, TrendingUp } from 'lucide-react';
import { AppShell, type NavItem } from '@/components/shared/AppShell';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { PageLoader } from '@/components/shared/PageLoader';
import { useRoleGuard } from '@/frontend/auth/hooks';

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/coach-dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'My Students', href: '/coach/students', icon: <Users className="h-4 w-4" /> },
  { label: 'Performance', href: '/coach/performance', icon: <TrendingUp className="h-4 w-4" /> },
];

export default function CoachLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthorized } = useRoleGuard('COACH');
  const pathname = usePathname();

  if (isLoading || !isAuthorized) {
    return <PageLoader />;
  }

  return (
    <ErrorBoundary>
      <AppShell navItems={NAV_ITEMS} activeHref={pathname} portalName="Coach Portal">
        {children}
      </AppShell>
    </ErrorBoundary>
  );
}
