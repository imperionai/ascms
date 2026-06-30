'use client';

import React, { useState } from 'react';
import { Menu, X, LogOut, Bell } from 'lucide-react';
import { useAuth } from '@/frontend/auth/context';
import { Avatar } from '@/components/shared/Avatar';
import { cn } from '@/frontend/utils/cn';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface AppShellProps {
  /** Navigation items for the current portal's sidebar. */
  navItems: NavItem[];
  /** Currently active href — used to highlight the active nav item. */
  activeHref?: string;
  /** Portal name shown in the sidebar header (e.g. "Admin Portal"). */
  portalName: string;
  children: React.ReactNode;
}

// ---------------------------------------------------------------------------
// AppShell
// ---------------------------------------------------------------------------

/**
 * Common layout shell shared by Admin, Coach, and Student portals.
 *
 * Composes:
 *   - Responsive sidebar (desktop: fixed left panel; mobile: slide-over drawer)
 *   - Top header bar with portal name, notifications bell, and user menu
 *   - Main content area
 *   - Footer with club branding
 *
 * Portal layouts pass their own navItems and portalName — no role logic
 * lives inside this component.
 */
export function AppShell({ navItems, activeHref, portalName, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Sidebar header */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <span className="text-sm font-bold text-primary-foreground">ASC</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">Arjuna Sports Club</p>
          <p className="truncate text-xs text-muted-foreground">{portalName}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={`${portalName} navigation`}>
        <ul role="list" className="space-y-1">
          {navItems.map((item) => {
            const isActive = item.href === activeHref;
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={cn(
                    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="shrink-0 text-[1.1rem]" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User info + logout at bottom of sidebar */}
      <div className="shrink-0 border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-md p-2">
          <Avatar size="sm" name={user?.username} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user?.username}</p>
            <p className="truncate text-xs text-muted-foreground capitalize">
              {user?.role?.toLowerCase()}
            </p>
          </div>
          <button
            onClick={() => void logout()}
            className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ------------------------------------------------------------------ */}
      {/* Desktop sidebar — always visible on lg+ */}
      {/* ------------------------------------------------------------------ */}
      <aside
        className="hidden w-64 shrink-0 border-r border-border bg-card lg:flex lg:flex-col"
        aria-label="Main sidebar"
      >
        {sidebarContent}
      </aside>

      {/* ------------------------------------------------------------------ */}
      {/* Mobile sidebar — slide-over drawer */}
      {/* ------------------------------------------------------------------ */}
      {sidebarOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
          {/* Drawer */}
          <aside
            className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card lg:hidden"
            aria-label="Mobile sidebar"
          >
            {/* Close button */}
            <button
              className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-accent"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebarContent}
          </aside>
        </>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Main area: header + content + footer */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top header */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 lg:px-6">
          {/* Hamburger — mobile only */}
          <button
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Portal name — desktop */}
          <h1 className="hidden text-base font-semibold text-foreground lg:block">
            {portalName}
          </h1>

          <div className="flex flex-1 items-center justify-end gap-2">
            {/* Notifications bell — placeholder for Phase 5.2+ */}
            <button
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable content area */}
        <main
          id="main-content"
          className="flex-1 overflow-y-auto p-4 lg:p-6"
          tabIndex={-1}
        >
          {children}
        </main>

        {/* Footer */}
        <footer className="shrink-0 border-t border-border bg-card px-4 py-2 lg:px-6">
          <p className="text-center text-xs text-muted-foreground">
            Arjuna Sports Club · Sports | Spirit | Life
          </p>
        </footer>
      </div>
    </div>
  );
}
