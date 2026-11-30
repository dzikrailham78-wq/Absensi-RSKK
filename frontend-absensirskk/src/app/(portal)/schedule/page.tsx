'use client';

import { ChevronLeft, ChevronRight, Clock, Calendar } from 'lucide-react';
import { useMySchedule } from '@/hooks/use-my-schedule';
import { hhmm, isoWeekday, type ScheduleCell } from '@/lib/schedule';
import { formatShortDate } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const CELL_STYLE: Record<ScheduleCell['kind'], string> = {
  assigned: 'border-emerald-300 bg-emerald-50',
  standard: 'border-dashed border-slate-300 bg-slate-50',
  none: 'border-slate-200 bg-white',
};

function timeRange(c: ScheduleCell): string {
  if (!c.template) return '';
  return `${hhmm(c.template.startTime)}–${hhmm(c.template.endTime)}`;
}

export default function SchedulePage() {
  const {
    monthLabel, year, monthIdx, days, category, assignedCount, todayCell,
    loading, error, goToMonth, goToday,
  } = useMySchedule();

  const firstWeekday = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
  const listed = days.filter((d) => d.kind !== 'none');
  const isFixed = category?.schedulingMode === 'fixed';

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="JADWAL SHIFT KERJA RSKK"
        title="Jadwal Kerja Saya"
        description={`Periode ${monthLabel} — lihat jadwal shift kerja dan jam masuk/pulang Anda.`}
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={goToday}
              className="h-8 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              Bulan Ini
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="h-8 w-8 rounded-xl border-teal-400/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToMonth(1)}
              aria-label="Bulan berikutnya"
              className="h-8 w-8 rounded-xl border-teal-400/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="flex flex-col items-start gap-3 border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-slate-800">Kalender Shift Bulanan</p>
              <p className="text-xs font-semibold text-emerald-700">{monthLabel}</p>
            </div>
          </div>
        </div>

        <CardContent className="p-4">
          {/* Info stat cards */}
          <div className="mb-4 grid gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kategori</p>
              <p className="font-bold text-slate-700">
                {category ? `${category.name} (${isFixed ? 'Tetap' : 'Roster'})` : '-'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Shift hari ini</p>
              <p className="font-bold text-slate-700">
                {todayCell?.template ? `${todayCell.template.name} · ${timeRange(todayCell)}` : 'Belum ada jadwal'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tercatat bulan ini</p>
              <p className="font-bold text-slate-700">{assignedCount} hari</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
              Memuat jadwal...
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 text-[11px] sm:gap-1.5 sm:text-xs">
              {WEEKDAYS.map((label) => (
                <div key={label} className="p-1 text-center font-bold text-slate-500 sm:p-2">
                  {label}
                </div>
              ))}
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {days.map((cell) => (
                <div
                  key={cell.date}
                  title={cell.template ? `${cell.template.name} ${timeRange(cell)}` : undefined}
                  className={cn(
                    'flex min-h-14 flex-col rounded-xl border p-1 transition sm:min-h-20 sm:p-2',
                    CELL_STYLE[cell.kind],
                    cell.isToday && 'ring-2 ring-emerald-500 shadow-sm',
                  )}
                >
                  <b className="text-slate-700">{cell.day}</b>
                  {cell.template && (
                    <>
                      <span className="mt-1 hidden truncate text-[10px] font-semibold text-slate-700 sm:block">
                        {cell.template.name}
                      </span>
                      <span className="mt-auto text-[9px] text-slate-500 sm:hidden">{hhmm(cell.template.startTime)}</span>
                      <span className="hidden text-[10px] text-slate-500 sm:block">{timeRange(cell)}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-3 w-3 rounded-md border border-emerald-300 bg-emerald-50" /> Jadwal tercatat
            </span>
            {isFixed && (
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-3 w-3 rounded-md border border-dashed border-slate-300 bg-slate-50" /> Jadwal standar
                (belum tercatat)
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-3 w-3 rounded-md ring-2 ring-emerald-500" /> Hari ini
            </span>
          </div>

          <p className="mt-3 text-[11px] text-slate-400 leading-relaxed">
            {isFixed
              ? 'Kategori Anda memakai jam kerja tetap. Hari yang belum tercatat mengikuti jam standar kategori dan baru tercatat saat Anda absen.'
              : 'Jadwal roster diatur oleh admin, atau tercatat otomatis saat Anda memilih shift di halaman absensi. Hari tanpa jadwal dibiarkan kosong.'}
          </p>
        </CardContent>
      </Card>

      {/* Daftar Jadwal Bulan Ini */}
      {!loading && (
        <Card className="overflow-hidden border-teal-200/60 shadow-sm">
          <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Clock className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-slate-800">Daftar Jadwal Bulan Ini</p>
            </div>
          </div>
          <CardContent className="p-4">
            {listed.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Belum ada jadwal pada bulan ini.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {listed.map((cell) => (
                  <li
                    key={cell.date}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg px-2 py-3 text-sm transition hover:bg-teal-50/40',
                      cell.isToday && 'font-semibold bg-emerald-50/40',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-slate-700">
                        {WEEKDAYS[isoWeekday(cell.date) - 1]}, {formatShortDate(cell.date)}
                        {cell.isToday && <span className="ml-2 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Hari ini</span>}
                      </p>
                      <p className="truncate text-xs text-slate-500">{cell.template?.name}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-semibold text-slate-700">{timeRange(cell)}</p>
                      <p className={cn(
                        'text-[10px]',
                        cell.kind === 'assigned' ? 'text-emerald-600 font-semibold' : 'text-slate-400',
                      )}>
                        {cell.kind === 'assigned' ? 'Tercatat' : 'Standar'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
