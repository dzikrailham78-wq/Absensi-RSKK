'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Menu, Clock, Bell, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { NotificationItem } from '@/hooks/use-notifications';
import { cn } from '@/lib/utils';

interface TopbarProps {
  title: string;
  userName: string;
  userInitial: string;
  isAdmin?: boolean;
  notifications?: NotificationItem[];
  notificationCount?: number;
  onNotificationClick?: (key?: string) => void;
  onMarkAllRead?: () => void;
  onToggleSidebar: () => void;
}

function formatShortRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function Topbar({
  title,
  userName,
  userInitial,
  isAdmin = false,
  notifications = [],
  notificationCount = 0,
  onNotificationClick,
  onMarkAllRead,
  onToggleSidebar,
}: TopbarProps) {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' WIB',
      );
      setCurrentDate(
        now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3.5 shadow-xs backdrop-blur-md sm:px-6">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle Menu"
          className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              {title}
            </h1>
          </div>
          <p className="hidden text-[11px] font-semibold text-emerald-700 sm:block">
            RSUD Kesehatan Kerja Provinsi Jawa Barat
          </p>
        </div>
      </div>

      {/* Right: Hospital Live Clock, Admin Notifications & User Badge */}
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
        {/* Live Date & Time WIB */}
        {currentTime && (
          <div className="hidden flex-col items-end rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-1.5 text-right md:flex">
            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
              <Clock className="h-3.5 w-3.5 text-emerald-600" />
              <span>{currentTime}</span>
            </div>
            <span className="text-[10px] font-medium text-emerald-700">{currentDate}</span>
          </div>
        )}

        {/* Hospital Online Pill */}
        <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100/70 px-3 py-1 text-[11px] font-semibold text-slate-700 lg:flex">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>Server Presensi Aktif</span>
        </div>

        {/* Notification Bell (Admin & Pegawai) */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={isAdmin ? 'Notifikasi Admin' : 'Notifikasi Pegawai'}
            className={cn(
              'relative flex h-10 w-10 items-center justify-center rounded-xl border transition',
              notificationCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100',
            )}
          >
            <Bell className="h-4 w-4" />
            {notificationCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-black leading-none text-white ring-2 ring-white">
                {notificationCount > 99 ? '99+' : notificationCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#071d2e] to-[#0c2f48] px-4 py-3 text-white">
                <div>
                  <p className="text-xs font-bold">
                    {isAdmin ? 'Notifikasi Konfirmasi Admin' : 'Notifikasi Pegawai'}
                  </p>
                  <p className="text-[10px] text-emerald-300">
                    {isAdmin
                      ? notificationCount > 0
                        ? `${notificationCount} item menunggu konfirmasi Anda`
                        : 'Semua pengajuan sudah ditinjau'
                      : notificationCount > 0
                        ? `${notificationCount} pembaruan status belum dibaca`
                        : 'Semua pembaruan sudah dibaca'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!isAdmin && notificationCount > 0 && onMarkAllRead && (
                    <button
                      type="button"
                      onClick={() => onMarkAllRead()}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                    >
                      Tandai Dibaca
                    </button>
                  )}
                  {notificationCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      {notificationCount}
                    </span>
                  )}
                </div>
              </div>

              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                    <p className="text-xs font-medium text-slate-500">
                      {isAdmin
                        ? 'Tidak ada pengajuan yang tertunda.'
                        : 'Belum ada notifikasi status pengajuan.'}
                    </p>
                  </div>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => {
                        onNotificationClick?.(n.key);
                        setNotifOpen(false);
                      }}
                      className={cn(
                        'flex items-start gap-2.5 px-4 py-3 transition hover:bg-emerald-50/50',
                        n.unread && 'bg-emerald-50/35',
                      )}
                    >
                      <span className="mt-0.5 text-base leading-none">{n.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn('line-clamp-2 text-xs text-slate-700', n.unread ? 'font-bold text-slate-900' : 'font-medium')}>
                            {n.text}
                          </p>
                          {n.unread && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                          )}
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatShortRelative(n.at)}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <Link
                href={isAdmin ? '/admin/notifications' : '/notifications'}
                onClick={() => setNotifOpen(false)}
                className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
              >
                Lihat Semua Notifikasi <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* User Pill */}
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 pr-3 shadow-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-600 text-xs font-black text-white shadow-xs">
            {userInitial}
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <span className="block max-w-[140px] truncate text-xs font-bold text-slate-900">
              {userName}
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-emerald-600 uppercase">
              {isAdmin ? 'Admin RSKK' : 'Pegawai RSKK'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
