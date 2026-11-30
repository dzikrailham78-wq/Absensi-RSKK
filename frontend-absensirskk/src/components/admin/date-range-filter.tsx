'use client';

import { CalendarClock } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { shiftDate, startOfMonth, todayWIB } from '@/lib/date';
import { cn } from '@/lib/utils';

interface DateRangeFilterProps {
  from: string;
  to: string;
  onRangeChange: (from: string, to: string) => void;
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;
  categories: { id: string | number; name: string }[];
}

const fieldClass =
  'mt-1 block h-9 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs outline-none focus:border-emerald-500';

/** Filter rentang tanggal + kategori shift yang dipakai di rekap absensi dan laporan harian admin. */
export function DateRangeFilter({
  from,
  to,
  onRangeChange,
  categoryId,
  onCategoryChange,
  categories,
}: DateRangeFilterProps) {
  const today = todayWIB();
  const isToday = from === today && to === today;
  const is7Days = from === shiftDate(today, -6) && to === today;
  const isMonth = from === startOfMonth(today) && to === today;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-[11px] font-bold tracking-wide text-slate-600 uppercase">
        Dari
        <input
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => {
            const next = e.target.value;
            if (!next) return;
            onRangeChange(next, to && next > to ? next : to || next);
          }}
          className={fieldClass}
        />
      </label>

      <label className="text-[11px] font-bold tracking-wide text-slate-600 uppercase">
        Sampai
        <input
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => {
            const next = e.target.value;
            if (!next) return;
            onRangeChange(from && next < from ? next : from || next, next);
          }}
          className={fieldClass}
        />
      </label>

      <label className="text-[11px] font-bold tracking-wide text-slate-600 uppercase">
        Kategori
        <Select
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
          className={`${fieldClass} min-w-[165px]`}
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </Select>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => onRangeChange(today, today)}
          className={cn(
            'h-9 gap-1.5 rounded-xl text-xs font-bold shadow-xs',
            isToday
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
          )}
        >
          <CalendarClock className="h-3.5 w-3.5" /> Hari Ini
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onRangeChange(shiftDate(today, -6), today)}
          className={cn(
            'h-9 rounded-xl text-xs font-semibold shadow-xs',
            is7Days
              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
          )}
        >
          7 Hari
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onRangeChange(startOfMonth(today), today)}
          className={cn(
            'h-9 rounded-xl text-xs font-semibold shadow-xs',
            isMonth
              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
          )}
        >
          Bulan Ini
        </Button>
      </div>
    </div>
  );
}
