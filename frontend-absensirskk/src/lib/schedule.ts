import type { MyAssignedShift, MyShiftCategory, MyShiftTemplate } from '@/lib/api/me-shifts';

/** Hari dalam seminggu ala ISO: 1 = Senin ... 7 = Minggu (sama dengan `workDays` di backend). */
export function isoWeekday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay(); // 0 = Minggu
  return js === 0 ? 7 : js;
}

export type ScheduleKind = 'assigned' | 'standard' | 'none';

export interface ScheduleCell {
  /** Tanggal YYYY-MM-DD */
  date: string;
  day: number;
  isToday: boolean;
  /** assigned = tercatat di roster, standard = jadwal tetap kategori (belum tercatat), none = kosong */
  kind: ScheduleKind;
  template: MyShiftTemplate | null;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Jadwal tetap (kategori `fixed`) untuk satu tanggal. Hanya dipakai bila tepat satu
 * template aktif yang berlaku pada hari itu, supaya tidak menebak shift yang salah.
 */
export function standardTemplateFor(
  dateStr: string,
  category: MyShiftCategory | null | undefined,
  templates: MyShiftTemplate[],
): MyShiftTemplate | null {
  if (!category || category.schedulingMode !== 'fixed') return null;
  const weekday = isoWeekday(dateStr);
  const matches = templates.filter((t) => {
    if (!t.active) return false;
    const days = (t.workDays || '1,2,3,4,5,6,7')
      .split(',')
      .map((x) => Number(x.trim()))
      .filter(Boolean);
    return days.includes(weekday);
  });
  return matches.length === 1 ? matches[0] : null;
}

/**
 * Isi sel kalender satu bulan. Mengembalikan array panjang `totalDays`
 * (indeks 0 = tanggal 1). Penambahan sel kosong di awal minggu dilakukan di halaman.
 */
export function buildMonthSchedule(
  year: number,
  monthIdx: number,
  assigned: MyAssignedShift[],
  category: MyShiftCategory | null | undefined,
  templates: MyShiftTemplate[],
  today: string,
): ScheduleCell[] {
  const totalDays = new Date(year, monthIdx + 1, 0).getDate();
  const byDate = new Map<string, MyAssignedShift>();
  assigned.forEach((a) => byDate.set(a.date, a));

  const cells: ScheduleCell[] = [];
  for (let day = 1; day <= totalDays; day++) {
    const date = `${year}-${pad(monthIdx + 1)}-${pad(day)}`;
    const row = byDate.get(date);
    if (row) {
      cells.push({ date, day, isToday: date === today, kind: 'assigned', template: row.template ?? null });
      continue;
    }
    const std = standardTemplateFor(date, category, templates);
    cells.push({
      date,
      day,
      isToday: date === today,
      kind: std ? 'standard' : 'none',
      template: std,
    });
  }
  return cells;
}

/** "08:00:00" -> "08:00" */
export function hhmm(time: string | null | undefined): string {
  return (time || '').slice(0, 5);
}