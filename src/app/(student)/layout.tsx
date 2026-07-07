'use client';

import { usePathname } from 'next/navigation';
import { LayoutDashboard, CreditCard, Wallet, Receipt, TrendingUp } from 'lucide-react';
import { AppShell, type NavItem } from '@/components/shared/AppShell';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { PageLoader } from '@/components/shared/PageLoader';
import { useRoleGuard } from '@/frontend/auth/hooks';

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/student/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  { label: 'My Fees', href: '/student/fees', icon: <CreditCard className="h-4 w-4" /> },
  { label: 'My Payments', href: '/student/payments', icon: <Wallet className="h-4 w-4" /> },
  { label: 'Receipts', href: '/student/receipts', icon: <Receipt className="h-4 w-4" /> },
  {
    label: 'Performance',
    href: '/student/performance',
    icon: <TrendingUp className="h-4 w-4" />,
  },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthorized } = useRoleGuard('STUDENT');
  const pathname = usePathname();

  if (isLoading || !isAuthorized) {
    return <PageLoader />;
  }

  return (
    <ErrorBoundary>
      <AppShell navItems={NAV_ITEMS} activeHref={pathname} portalName="Student Portal">
        {children}
      </AppShell>
    </ErrorBoundary>
  );
}
