'use client';

import Link from 'next/link';
import { RefreshCw, ArrowRight, Bell, CheckCircle2, CheckCheck } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useNotifications } from '@/hooks/use-notifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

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

export default function NotificationsPage() {
  const { user } = useAuth();
  const { items, unreadCount, loading, error, reload, markRead, markAllRead } = useNotifications({
    userKey: user?.nip || user?.id,
  });

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="PEMBARUAN STATUS RSKK"
        title="Notifikasi Saya"
        description="Update status pengajuan izin, cuti, sakit, dinas luar, dan laporan harian Anda."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={markAllRead}
                className="h-8 gap-1.5 rounded-xl border-emerald-400/40 bg-white/10 text-xs font-bold text-white hover:bg-white/20 hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Tandai Semua Dibaca
              </Button>
            )}
            <Button
              size="sm"
              onClick={reload}
              disabled={loading}
              className="h-8 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Muat Ulang
            </Button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="overflow-hidden border-teal-200/60 shadow-sm">
          <CardContent className="flex flex-col items-center gap-2 py-16 text-sm text-slate-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
            Memuat notifikasi...
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="overflow-hidden border-emerald-200/60 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-500">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <p className="text-sm font-bold text-slate-700">Belum ada notifikasi.</p>
            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              Pembaruan status pengajuan izin, cuti, dinas, dan laporan Anda akan tampil di sini.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => {
            const isApproved = n.status === 'approved';
            const isRejected = n.status === 'rejected';
            return (
              <Link
                key={n.id}
                href={n.href}
                onClick={() => markRead(n.key)}
                className="block"
              >
                <Card
                  className={cn(
                    'overflow-hidden shadow-xs transition-all duration-200 hover:shadow-md',
                    n.unread
                      ? isRejected
                        ? 'border-rose-300 bg-rose-50/35 hover:border-rose-400'
                        : 'border-emerald-300 bg-emerald-50/35 hover:border-emerald-400'
                      : 'border-slate-200/80 hover:border-teal-300',
                  )}
                >
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg shadow-xs',
                          isApproved
                            ? 'border-emerald-200 bg-emerald-50'
                            : isRejected
                              ? 'border-rose-200 bg-rose-50'
                              : 'border-amber-200 bg-amber-50',
                        )}
                      >
                        <span className="leading-none">
                          {n.icon || <Bell className="h-4 w-4 text-teal-600" />}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {n.unread && (
                            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              Baru
                            </span>
                          )}
                          <span
                            className={cn(
                              'rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase',
                              isApproved
                                ? 'border-emerald-200 bg-emerald-100 text-emerald-700'
                                : isRejected
                                  ? 'border-rose-200 bg-rose-100 text-rose-700'
                                  : 'border-amber-200 bg-amber-100 text-amber-700',
                            )}
                          >
                            {isApproved ? 'Disetujui' : isRejected ? 'Ditolak' : 'Menunggu'}
                          </span>
                        </div>
                        <p className={cn('mt-1 text-sm text-slate-800', n.unread ? 'font-bold' : 'font-medium')}>
                          {n.text}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">{formatRelative(n.at)}</p>
                      </div>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-xs transition hover:bg-emerald-100 sm:inline-flex">
                      Lihat <ArrowRight className="h-3.5 w-3.5" />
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
