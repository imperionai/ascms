'use client';

import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  UserCog,
  Dumbbell,
  Calendar,
  CreditCard,
  Receipt,
  TrendingUp,
  GraduationCap,
  LayoutGrid,
  Wallet,
  FileText,
  Settings,
  ClipboardList, // ← added: icon for the new Registrations nav item
} from 'lucide-react';
import { AppShell, type NavItem } from '@/components/shared/AppShell';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import { PageLoader } from '@/components/shared/PageLoader';
import { useRoleGuard } from '@/frontend/auth/hooks';

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Students', href: '/students', icon: <Users className="h-4 w-4" /> },
  { label: 'Coaches', href: '/coaches', icon: <UserCog className="h-4 w-4" /> },
  { label: 'Sports', href: '/sports', icon: <Dumbbell className="h-4 w-4" /> },
  { label: 'Batches', href: '/batches', icon: <Calendar className="h-4 w-4" /> },
  { label: 'Registrations', href: '/registrations', icon: <ClipboardList className="h-4 w-4" /> }, // ← added
  { label: 'Fee Management', href: '/fees', icon: <CreditCard className="h-4 w-4" /> },
  { label: 'Payments', href: '/payments', icon: <CreditCard className="h-4 w-4" /> },
  { label: 'Receipts', href: '/receipts', icon: <Receipt className="h-4 w-4" /> },
  { label: 'Financial Report', href: '/reports/financial', icon: <TrendingUp className="h-4 w-4" /> },
  { label: 'Student Report', href: '/reports/students', icon: <GraduationCap className="h-4 w-4" /> },
  { label: 'Batch Report', href: '/reports/batches', icon: <LayoutGrid className="h-4 w-4" /> },
  { label: 'Payment Report', href: '/reports/payments', icon: <Wallet className="h-4 w-4" /> },
  { label: 'Receipt Report', href: '/reports/receipts', icon: <FileText className="h-4 w-4" /> },
  { label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" /> },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthorized } = useRoleGuard('ADMIN');
  const pathname = usePathname();

  if (isLoading || !isAuthorized) {
    return <PageLoader />;
  }

  return (
    <ErrorBoundary>
      <AppShell navItems={NAV_ITEMS} activeHref={pathname} portalName="Admin Portal">
        {children}
      </AppShell>
    </ErrorBoundary>
  );
}