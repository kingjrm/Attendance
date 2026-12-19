import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { AppShell, type NavItem } from '@/components/AppShell';

const studentNav: NavItem[] = [
  { href: '/student/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/student/profile', label: 'My Profile', icon: 'profile' },
  { href: '/', label: 'Check-In Kiosk', icon: 'scan' },
];

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role !== 'student') {
    redirect('/student/login');
  }

  return (
    <AppShell
      portalLabel="Student Portal"
      userName={session.name}
      userSubtitle={session.identifier}
      navItems={studentNav}
      loginRedirect="/student/login"
    >
      {children}
    </AppShell>
  );
}
