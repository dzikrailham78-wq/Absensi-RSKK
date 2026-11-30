import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Camera,
  CalendarCheck,
  FileText,
  Briefcase,
  ClipboardList,
  CalendarDays,
  CalendarClock,
  UserRound,
  Bell,
  CalendarRange,
  Users,
  ShieldCheck,
  Clock4,
  BarChart3,
  Settings,
  History,
  LogOut,
} from 'lucide-react';

export interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const EMPLOYEE_MENU: MenuItem[] = [
  { label: 'Dashboard Saya', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Swafoto Absensi', href: '/attendance', icon: Camera },
  { label: 'Riwayat Saya', href: '/history', icon: CalendarCheck },
  { label: 'Pengajuan Izin / Cuti', href: '/leave', icon: FileText },
  { label: 'Pengajuan Dinas', href: '/duty', icon: Briefcase },
  { label: 'Laporan Harian', href: '/daily-report', icon: ClipboardList },
  { label: 'Jadwal Saya', href: '/schedule', icon: CalendarClock },
  { label: 'Kalender Kehadiran', href: '/calendar', icon: CalendarDays },
  { label: 'Profil Saya', href: '/profile', icon: UserRound },
  { label: 'Notifikasi', href: '/notifications', icon: Bell },
];

export const ADMIN_MENU: MenuItem[] = [
  { label: 'Dashboard Monitoring', href: '/admin', icon: LayoutDashboard },
  { label: 'Rekap Absensi', href: '/admin/rekap', icon: CalendarRange },
  { label: 'Pengajuan Izin & Cuti', href: '/admin/leaves', icon: FileText },
  { label: 'Pengajuan Dinas', href: '/admin/duty', icon: Briefcase },
  { label: 'Laporan Harian', href: '/admin/daily-reports', icon: ClipboardList },
  { label: 'Kelola Pegawai', href: '/admin/employees', icon: Users },
  { label: 'Kelola Jabatan', href: '/admin/roles', icon: ShieldCheck },
  { label: 'Jam Kerja', href: '/admin/workhours', icon: Clock4 },
  { label: 'Jadwal Roster', href: '/admin/roster', icon: CalendarDays },
  { label: 'Laporan', href: '/admin/reports', icon: BarChart3 },
  { label: 'Pengaturan Sistem', href: '/admin/settings', icon: Settings },
  { label: 'Audit Log', href: '/admin/audit', icon: History },
  { label: 'Notifikasi', href: '/admin/notifications', icon: Bell },
];

export const LOGOUT_ICON = LogOut;