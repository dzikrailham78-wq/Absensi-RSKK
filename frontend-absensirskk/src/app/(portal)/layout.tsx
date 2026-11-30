'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useAdminNotifications } from '@/hooks/use-admin-notifications';
import { useNotifications } from '@/hooks/use-notifications';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { EMPLOYEE_MENU, ADMIN_MENU } from '@/lib/menu-config';
import { Building2, ShieldCheck, HeartHandshake } from 'lucide-react';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout, isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAdminUser = !!user && user.role === 'admin';
  const { items: adminNotifications, counts: adminCounts } = useAdminNotifications({
    enabled: isAdminUser,
    pollMs: 30000,
  });
  const {
    items: empNotifications,
    unreadCount: empUnreadCount,
    markRead: markEmpNotifRead,
    markAllRead: markAllEmpNotifRead,
  } = useNotifications({
    enabled: !!user && !isAdminUser,
    pollMs: 30000,
    userKey: user?.nip || user?.id,
  });

  useEffect(() => {
    if (!loading && !isAuthenticated()) {
      router.replace('/login');
    }
  }, [loading, isAuthenticated, router]);

  // Halaman /admin/* hanya untuk administrator. Selain admin dialihkan ke dashboard.
  const isAdminArea = (pathname ?? '').startsWith('/admin');
  const blockedFromAdmin = !!user && isAdminArea && user.role !== 'admin';
  useEffect(() => {
    if (!loading && blockedFromAdmin) {
      router.replace('/dashboard');
    }
  }, [loading, blockedFromAdmin, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-2xl font-black text-white shadow-xl shadow-emerald-500/25 animate-bounce">
            +
          </div>
          <p className="text-sm font-bold text-white tracking-wide">RSUD KESEHATAN KERJA JABAR</p>
          <p className="text-xs text-emerald-400">Memuat data portal pegawai...</p>
        </div>
      </div>
    );
  }

  if (blockedFromAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Mengalihkan ke dashboard...
      </div>
    );
  }

  const isAdmin = user.role === 'admin';
  const menu = isAdmin ? ADMIN_MENU : EMPLOYEE_MENU;
  const currentTitle = menu.find((m) => m.href === pathname)?.label ?? 'Portal Absensi RSKK';
  const initial = (user.name || 'P').trim().charAt(0).toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const sidebarBadges = isAdmin
    ? {
        '/admin/leaves': adminCounts.leave,
        '/admin/duty': adminCounts.duty,
        '/admin/daily-reports': adminCounts.report,
        '/admin/rekap': adminCounts.flag,
        '/admin/notifications': adminCounts.total,
      }
    : {
        '/notifications': empUnreadCount,
      };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/20 to-slate-100 text-slate-800">
      <Sidebar
        role={user.role}
        userName={user.name}
        open={sidebarOpen}
        badges={sidebarBadges}
        onLogout={handleLogout}
        onCloseMobile={() => setSidebarOpen(false)}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          title={currentTitle}
          userName={user.name}
          userInitial={initial}
          isAdmin={isAdmin}
          notifications={isAdmin ? adminNotifications : empNotifications}
          notificationCount={isAdmin ? adminCounts.total : empUnreadCount}
          onNotificationClick={isAdmin ? undefined : markEmpNotifRead}
          onMarkAllRead={isAdmin ? undefined : markAllEmpNotifRead}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
        
        {/* Hospital Official Footer */}
        <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-4 text-center text-xs text-slate-500 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex w-full flex-col items-center justify-between gap-2 sm:flex-row">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-600 text-[11px] font-black text-white">
                +
              </span>
              <span>RSUD Kesehatan Kerja Provinsi Jawa Barat</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Jl. Raya Rancaekek KM. 27 No. 612, Kab. Bandung • Sistem Presensi & K3 Pegawai
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}