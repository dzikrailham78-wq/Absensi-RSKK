'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  FileText,
  Car,
  ClipboardList,
  Flag,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  useAdminNotifications,
  type AdminNotificationCategory,
} from '@/hooks/use-admin-notifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { cn } from '@/lib/utils';

type TabFilter = 'all' | AdminNotificationCategory;

const CATEGORY_META: Record<
  AdminNotificationCategory,
  { label: string; badge: string; iconBg: string; Icon: typeof FileText }
> = {
  leave: {
    label: 'Izin / Cuti / Sakit',
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
    iconBg: 'bg-amber-100 text-amber-700',
    Icon: FileText,
  },
  duty: {
    label: 'Dinas Luar',
    badge: 'border-sky-200 bg-sky-50 text-sky-700',
    iconBg: 'bg-sky-100 text-sky-700',
    Icon: Car,
  },
  report: {
    label: 'Laporan Harian',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    iconBg: 'bg-emerald-100 text-emerald-700',
    Icon: ClipboardList,
  },
  flag: {
    label: 'Absensi Ditandai',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    iconBg: 'bg-rose-100 text-rose-700',
    Icon: Flag,
  },
};

function formatRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminNotificationsPage() {
  const { items, counts, loading, error, reload } = useAdminNotifications({ pollMs: 0 });
  const [tab, setTab] = useState<TabFilter>('all');

  const filtered = useMemo(
    () => (tab === 'all' ? items : items.filter((item) => item.category === tab)),
    [items, tab],
  );

  const tabs: { key: TabFilter; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: counts.total },
    { key: 'leave', label: 'Izin / Cuti / Sakit', count: counts.leave },
    { key: 'duty', label: 'Dinas Luar', count: counts.duty },
    { key: 'report', label: 'Laporan Harian', count: counts.report },
    { key: 'flag', label: 'Absensi Ditandai', count: counts.flag },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="PUSAT TINDAK LANJUT ADMIN RSKK"
        title="Notifikasi Admin"
        description="Daftar pengajuan izin/sakit, dinas luar, laporan harian, dan absensi yang belum dikonfirmasi."
        actions={
          <Button
            size="sm"
            onClick={reload}
            disabled={loading}
            className="gap-2 bg-emerald-600 font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Muat Ulang
          </Button>
        }
      />

      {/* Counter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">
              Izin / Cuti / Sakit
            </p>
            <p className="mt-1 text-2xl font-black text-amber-700">{counts.leave}</p>
          </CardContent>
        </Card>
        <Card className="border-sky-200 bg-sky-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-sky-700 uppercase">
              Dinas Luar
            </p>
            <p className="mt-1 text-2xl font-black text-sky-700">{counts.duty}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
              Laporan Harian
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{counts.report}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">
              Absensi Ditandai
            </p>
            <p className="mt-1 text-2xl font-black text-rose-700">{counts.flag}</p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
              tab === t.key
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50',
            )}
          >
            <span>{t.label}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                tab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700',
              )}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-400">
            Memuat notifikasi...
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-emerald-200/70">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada yang perlu dikonfirmasi pada kategori ini.
            </p>
            <p className="text-xs text-slate-400">
              Semua pengajuan dan laporan yang masuk sudah ditinjau.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => {
            const meta = CATEGORY_META[n.category];
            const Icon = meta.Icon;
            return (
              <Link key={n.id} href={n.href} className="block">
                <Card className="border-slate-200/90 transition hover:border-emerald-300 hover:bg-emerald-50/20 hover:shadow-md">
                  <CardContent className="flex items-center justify-between gap-4 p-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          meta.iconBg,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                              meta.badge,
                            )}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-slate-400">{formatRelative(n.at)}</span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-800">{n.text}</p>
                      </div>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:inline-flex">
                      Tinjau <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
