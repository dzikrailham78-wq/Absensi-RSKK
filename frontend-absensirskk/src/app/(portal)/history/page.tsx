'use client';

import { RefreshCw, Briefcase, Camera, FileText, CheckCircle2, Clock, Target, TrendingUp } from 'lucide-react';
import {
  attendanceStatusLabel,
  isDutyRecord,
  leaveTypeLabel,
  useAttendanceHistory,
} from '@/hooks/use-attendance-history';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

const STATUS_BADGE: Record<string, string> = {
  APPROVED: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-300',
  PENDING: 'bg-amber-100 text-amber-700 border-amber-300',
  ontime: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  late: 'bg-amber-100 text-amber-700 border-amber-300',
  early_leave: 'bg-amber-100 text-amber-700 border-amber-300',
  outside_with_note: 'bg-orange-100 text-orange-700 border-orange-300',
  incomplete: 'bg-slate-100 text-slate-600 border-slate-300',
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} Jam ${m} Mnt` : `${h} Jam`;
}

export default function HistoryPage() {
  const { month, setMonth, items, summary, loading, error, reload } = useAttendanceHistory();

  const percentage = summary && summary.targetMenit > 0
    ? Math.min(100, Math.round((summary.menitKerja / summary.targetMenit) * 100))
    : summary && summary.totalHariKerja > 0
      ? Math.round((summary.hadir / summary.totalHariKerja) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="RIWAYAT KEHADIRAN RSKK"
        title="Riwayat & Ringkasan Absensi"
        description="Ringkasan kehadiran bulanan dan log riwayat absensi, izin, serta dinas Anda."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-8 rounded-xl border border-teal-400/30 bg-white/10 px-3 text-xs font-semibold text-white outline-none scheme-dark focus:border-emerald-400"
            />
            <Button
              size="sm"
              onClick={reload}
              disabled={loading}
              className="h-8 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Ringkasan Absensi Bulanan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="overflow-hidden border-emerald-200/70 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Kehadiran</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">
              {summary ? `${summary.hadir} / ${summary.totalHariKerja}` : '—'}
            </div>
            <p className="mt-1 text-[11px] text-emerald-600">
              {summary && summary.totalHariKerja > 0
                ? `${Math.round((summary.hadir / summary.totalHariKerja) * 100)}% hari kerja`
                : 'Hari kerja bulan ini'}
            </p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-teal-200/70 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">Waktu Kerja</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-teal-600">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">
              {summary ? formatMinutes(summary.menitKerja) : '—'}
            </div>
            <p className="mt-1 text-[11px] text-teal-600">Total jam kerja efektif</p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-blue-200/70 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Target Jam</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <Target className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">
              {summary ? formatMinutes(summary.targetMenit) : '—'}
            </div>
            <p className="mt-1 text-[11px] text-blue-600">Target shift bulanan</p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-purple-200/70 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Capaian</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">{percentage}%</div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-purple-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Log Riwayat Kehadiran */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <FileText className="h-4 w-4" />
            </span>
            <p className="text-[15px] font-bold text-slate-800">Log Aktivitas & Riwayat</p>
          </div>
        </div>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="w-full border-collapse text-left text-xs">
              <TableHeader>
                <TableRow className="border-b bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <TableHead className="px-4 py-3 font-semibold">Aktivitas</TableHead>
                  <TableHead className="px-4 py-3 font-semibold">Waktu</TableHead>
                  <TableHead className="px-4 py-3 font-semibold">Keterangan</TableHead>
                  <TableHead className="px-4 py-3 font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
                        Memuat riwayat...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-slate-400">
                      Belum ada riwayat pada bulan {month}.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => {
                    if (item.kind === 'attendance') {
                      const r = item.record;
                      return (
                        <TableRow key={`att-${item.id}`} className="transition hover:bg-teal-50/30">
                          <TableCell className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                <Camera className="h-3.5 w-3.5" />
                              </span>
                              <div>
                                <p className="font-bold text-slate-800">
                                  {r.type === 'in' ? 'Absen Masuk' : 'Absen Pulang'}
                                </p>
                                <span className="text-[10px] font-semibold uppercase text-teal-700">
                                  {r.workType?.toUpperCase()}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                            {formatDateTime(r.serverTime)}
                          </TableCell>
                          <TableCell className="max-w-xs px-4 py-3 text-slate-600">
                            {r.note ? <span className="italic">{r.note}</span> : <span className="text-slate-300">-</span>}
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <span className={cn('inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold', STATUS_BADGE[r.status])}>
                              {attendanceStatusLabel(r.status)}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    }

                    const r = item.record;
                    const duty = isDutyRecord(r);
                    return (
                      <TableRow key={`leave-${item.id}`} className="transition hover:bg-teal-50/30">
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full', duty ? 'bg-sky-100 text-sky-600' : 'bg-amber-100 text-amber-600')}>
                              {duty ? <Briefcase className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                            </span>
                            <div>
                              <p className="font-bold text-slate-800">
                                {duty ? 'Dinas Luar' : leaveTypeLabel(r.type)}
                              </p>
                              <span className="text-[10px] font-semibold uppercase text-slate-400">
                                {duty ? 'Penugasan' : 'Pengajuan'}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                          {formatDateTime(r.createdAt)}
                        </TableCell>
                        <TableCell className="max-w-xs px-4 py-3 text-slate-600">
                          <div className="line-clamp-2">{r.reason || '-'}</div>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <span className={cn('inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold', STATUS_BADGE[r.status])}>
                            {r.status === 'APPROVED' ? 'DISETUJUI' : r.status === 'REJECTED' ? 'DITOLAK' : 'MENUNGGU'}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
