'use client';

import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useAttendanceCalendar, type DayMark } from '@/hooks/use-attendance-calendar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const MARK_STYLE: Record<DayMark, string> = {
  hadir: 'border-emerald-300 bg-emerald-50',
  terlambat: 'border-amber-300 bg-amber-50',
  izin: 'border-sky-300 bg-sky-50',
};

const MARK_LABEL: Record<DayMark, string> = {
  hadir: '🟢 Hadir',
  terlambat: '🟠 Terlambat',
  izin: '🔵 Izin/Cuti',
};

export default function CalendarPage() {
  const { monthLabel, cells, loading, error, goToMonth } = useAttendanceCalendar();

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="KALENDER PRESENSI RSKK"
        title="Kalender Kehadiran"
        description={`Rekap harian kehadiran, keterlambatan, dan izin/cuti untuk ${monthLabel}.`}
        actions={
          <div className="flex items-center gap-1.5">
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
        <div className="flex flex-row items-center justify-between border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-slate-800">Ringkasan Bulanan</p>
              <p className="text-xs font-semibold text-emerald-700">{monthLabel}</p>
            </div>
          </div>
        </div>
        <CardContent className="p-4">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
              Memuat kalender...
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 text-[11px] sm:gap-1.5 sm:text-xs">
              {WEEKDAYS.map((label) => (
                <div key={label} className="p-1 text-center font-bold text-slate-500 sm:p-2">
                  {label}
                </div>
              ))}
              {cells.map((cell, idx) =>
                cell ? (
                  <div
                    key={cell.day}
                    className={cn(
                      'flex min-h-12 flex-col rounded-xl border p-1 transition sm:min-h-16 sm:p-2',
                      cell.mark ? MARK_STYLE[cell.mark] : 'border-slate-200 bg-white',
                    )}
                  >
                    <b className="text-slate-700">{cell.day}</b>
                    {cell.mark && (
                      <span className="mt-1 hidden truncate text-[10px] text-slate-600 sm:block">
                        {cell.mark === 'izin' ? `🔵 ${cell.label}` : MARK_LABEL[cell.mark]}
                      </span>
                    )}
                  </div>
                ) : (
                  <div key={`empty-${idx}`} />
                ),
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-3 w-3 rounded-md border border-emerald-300 bg-emerald-50" />
              Hadir
            </span>
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-3 w-3 rounded-md border border-amber-300 bg-amber-50" />
              Terlambat
            </span>
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-3 w-3 rounded-md border border-sky-300 bg-sky-50" />
              Izin/Cuti
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
