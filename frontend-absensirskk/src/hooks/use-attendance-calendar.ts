
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMyAttendances } from '@/lib/api/attendance';
import { getMyLeaves } from '@/lib/api/leaves';
import { leaveTypeLabel } from '@/lib/leave-labels';
import type { AttendanceRecord } from '@/types/attendance';

export type DayMark = 'hadir' | 'terlambat' | 'izin';

export interface CalendarCell {
  day: number;
  mark: DayMark | null;
  label: string | null;
}

function toMonthParam(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function useAttendanceCalendar() {
  const [cursor, setCursor] = useState(() => new Date());
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [leaveDays, setLeaveDays] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const year = cursor.getFullYear();
  const monthIdx = cursor.getMonth();
  const month = toMonthParam(cursor);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [attendanceRows, leaves] = await Promise.all([getMyAttendances(month), getMyLeaves()]);
      setAttendances(attendanceRows);

      const days: Record<number, string> = {};
      leaves
        .filter((x) => x.status === 'APPROVED')
        .forEach((x) => {
          const start = new Date(`${x.startDate}T00:00:00`);
          const end = new Date(`${x.endDate || x.startDate}T00:00:00`);
          if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;

          let cur = start;
          let guard = 0;
          while (cur <= end && guard < 60) {
            if (cur.getFullYear() === year && cur.getMonth() === monthIdx) {
              days[cur.getDate()] = x.type;
            }
            cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
            guard++;
          }
        });
      setLeaveDays(days);
    } catch {
      setError('Gagal memuat data kalender.');
    } finally {
      setLoading(false);
    }
  }, [month, year, monthIdx]);

  useEffect(() => { load(); }, [load]);

  const goToMonth = useCallback((delta: number) => {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  }, []);

  const monthLabel = useMemo(
    () => cursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    [cursor],
  );

  const cells = useMemo<(CalendarCell | null)[]>(() => {
    const firstWeekday = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
    const totalDays = new Date(year, monthIdx + 1, 0).getDate();

    const byDay: Record<number, AttendanceRecord> = {};
    attendances.forEach((a) => {
      const d = new Date(a.serverTime);
      if (d.getFullYear() === year && d.getMonth() === monthIdx) {
        byDay[d.getDate()] = a;
      }
    });

    const result: (CalendarCell | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) result.push(null);
    for (let day = 1; day <= totalDays; day++) {
      const leaveType = leaveDays[day];
      const attendance = byDay[day];

      if (leaveType) {
        result.push({ day, mark: 'izin', label: leaveTypeLabel(leaveType) });
      } else if (attendance) {
        result.push({ day, mark: attendance.status === 'late' ? 'terlambat' : 'hadir', label: null });
      } else {
        result.push({ day, mark: null, label: null });
      }
    }
    return result;
  }, [attendances, leaveDays, year, monthIdx]);

  return { monthLabel, cells, loading, error, goToMonth, reload: load };
}