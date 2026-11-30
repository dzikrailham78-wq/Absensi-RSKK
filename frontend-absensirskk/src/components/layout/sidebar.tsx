'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { EMPLOYEE_MENU, ADMIN_MENU, LOGOUT_ICON as LogOut } from '@/lib/menu-config';
import { Shield, Sparkles, Building2 } from 'lucide-react';

interface SidebarProps {
  role: string;
  userName: string;
  open: boolean;
  badges?: Record<string, number>;
  onLogout: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({ role, userName, open, badges, onLogout, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = role === 'admin';
  const menu = isAdmin ? ADMIN_MENU : EMPLOYEE_MENU;
  const initial = (userName || 'P').trim().charAt(0).toUpperCase();

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#0a1826] text-slate-100 shadow-2xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 border-r border-[#163047]',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* RSKK Hospital Brand Header */}
        <div className="relative border-b border-[#163047] bg-gradient-to-b from-[#0f2438] to-[#0a1826] px-5 py-5">
          <div className="flex items-center gap-3">
            {/* Medical Cross Hospital Icon */}
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25">
              <span className="text-2xl font-black leading-none select-none">+</span>
              <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 ring-2 ring-[#0a1826]">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-950" />
              </div>
            </div>

            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-extrabold tracking-tight text-white">
                  RSUD KESEHATAN KERJA
                </span>
              </div>
              <p className="truncate text-[10.5px] font-semibold text-emerald-400 tracking-wide uppercase mt-0.5">
                Provinsi Jawa Barat
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300 border border-emerald-500/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {isAdmin ? 'ADMINISTRATOR' : 'PORTAL PEGAWAI'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-4 scrollbar-thin">
          <div className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Menu {isAdmin ? 'Manajemen & Monitoring' : 'Layanan Kehadiran'}
          </div>

          {menu.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-300 transition-all duration-150 hover:bg-emerald-500/10 hover:text-emerald-300',
                  active &&
                    'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-md shadow-emerald-900/30 hover:bg-emerald-600 hover:text-white',
                )}
              >
                {/* Active Indicator Bar */}
                {active && (
                  <span className="absolute -left-1.5 h-6 w-1 rounded-r-full bg-emerald-300" />
                )}
                <div
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors',
                    active ? 'bg-white/20 text-white' : 'bg-slate-800/80 text-slate-400 group-hover:bg-emerald-500/20 group-hover:text-emerald-300',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="flex-1 truncate">{item.label}</span>
                {badges && (badges[item.href] ?? 0) > 0 && (
                  <span
                    className={cn(
                      'ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none',
                      active
                        ? 'bg-white text-emerald-700'
                        : item.href === '/admin/notifications' || item.href === '/notifications'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-950',
                    )}
                  >
                    {badges[item.href] > 99 ? '99+' : badges[item.href]}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Hospital Bottom Info & User Snippet */}
        <div className="border-t border-[#163047] bg-[#07131f]/90 p-3.5">
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#1a3852] bg-[#0c1f30] p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-xs font-black text-white shadow-inner">
              {initial}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-bold text-white">{userName}</p>
              <p className="truncate text-[10px] text-slate-400 mt-0.5">
                {isAdmin ? 'Pengelola Sistem' : 'Tenaga Kesehatan / Pegawai'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-bold text-rose-300 transition-all duration-150 hover:bg-rose-500/20 hover:text-rose-200 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar Portal</span>
          </button>

          <p className="mt-2.5 text-center text-[10px] text-slate-500 font-medium">
            RSUD Kesehatan Kerja Jabar © 2026
          </p>
        </div>
      </aside>
    </>
  );
}
