'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  QrCode,
  X,
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Clock,
  UserCircle,
  ScanLine,
} from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';

type IconKey =
  | 'dashboard'
  | 'students'
  | 'classes'
  | 'logs'
  | 'settings'
  | 'profile'
  | 'scan';

const iconMap: Record<IconKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  students: Users,
  classes: BookOpen,
  logs: ClipboardList,
  settings: Clock,
  profile: UserCircle,
  scan: ScanLine,
};

export interface NavItem {
  href: string;
  label: string;
  icon: IconKey;
}

interface AppShellProps {
  portalLabel: string;
  userName: string;
  userSubtitle: string;
  navItems: NavItem[];
  loginRedirect: string;
  children: React.ReactNode;
}

export function AppShell({
  portalLabel,
  userName,
  userSubtitle,
  navItems,
  loginRedirect,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push(loginRedirect);
      router.refresh();
    }
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-slate-200/80 px-4',
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
            <QrCode className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900">Attendly</p>
              <p className="truncate text-[11px] font-medium text-slate-500">{portalLabel}</p>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon];
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/60'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                collapsed && !isMobile && 'justify-center px-2'
              )}
            >
              <Icon
                className={cn('h-5 w-5 shrink-0', active ? 'text-indigo-600' : 'text-slate-400')}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer user + logout */}
      <div className="border-t border-slate-200/80 p-3">
        {(!collapsed || isMobile) && (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {getInitials(userName) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
              <p className="truncate text-xs text-slate-500">{userSubtitle}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title={collapsed && !isMobile ? 'Sign out' : undefined}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {(!collapsed || isMobile) && <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'relative hidden shrink-0 border-r border-slate-200/80 transition-all duration-200 lg:block',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute top-20 -right-3 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] shadow-xl">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar for mobile */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">Attendly · {portalLabel}</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
            {getInitials(userName) || 'U'}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
