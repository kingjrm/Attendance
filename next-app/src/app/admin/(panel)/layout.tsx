import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { AppShell, type NavItem } from '@/components/AppShell';

const adminNav: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/admin/students', label: 'Students', icon: 'students' },
  { href: '/admin/classes', label: 'Classes & Subjects', icon: 'classes' },
  { href: '/admin/attendance', label: 'Attendance Logs', icon: 'logs' },
  { href: '/admin/settings', label: 'Time Windows', icon: 'settings' },
  { href: '/', label: 'Check-In Kiosk', icon: 'scan' },
];

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    redirect('/admin/login');
  }

  return (
    <AppShell
      portalLabel="Admin Console"
      userName={session.name}
      userSubtitle={`@${session.identifier}`}
      navItems={adminNav}
      loginRedirect="/admin/login"
    >
      {children}
    </AppShell>
  );
}
