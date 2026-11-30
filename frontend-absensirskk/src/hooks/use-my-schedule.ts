'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getMyAvailableTemplates,
  getMyShifts,
  type MyAssignedShift,
  type MyShiftCategory,
  type MyShiftTemplate,
} from '@/lib/api/me-shifts';
import { todayWIB } from '@/lib/date';
import { buildMonthSchedule } from '@/lib/schedule';
import { getErrorMessage } from '@/lib/errors';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function useMySchedule() {
  const [cursor, setCursor] = useState(() => new Date());
  const [assigned, setAssigned] = useState<MyAssignedShift[]>([]);
  const [category, setCategory] = useState<MyShiftCategory | null>(null);
  const [templates, setTemplates] = useState<MyShiftTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const year = cursor.getFullYear();
  const monthIdx = cursor.getMonth();
  const totalDays = new Date(year, monthIdx + 1, 0).getDate();
  const from = `${year}-${pad(monthIdx + 1)}-01`;
  const to = `${year}-${pad(monthIdx + 1)}-${pad(totalDays)}`;

  // Kategori & template hanya dimuat sekali. Bila gagal (mis. pegawai belum punya kategori),
  // jadwal roster tetap ditampilkan.
  useEffect(() => {
    getMyAvailableTemplates()
      .then((res) => {
        setCategory(res.category);
        setTemplates(res.templates);
      })
      .catch(() => {
        setCategory(null);
        setTemplates([]);
      });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAssigned(await getMyShifts(from, to));
    } catch (err) {
      setAssigned([]);
      setError(getErrorMessage(err, 'Gagal memuat jadwal.'));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const goToMonth = useCallback((delta: number) => {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  }, []);

  const goToday = useCallback(() => setCursor(new Date()), []);

  const monthLabel = useMemo(
    () => cursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    [cursor],
  );

  const today = todayWIB();
  const days = useMemo(
    () => buildMonthSchedule(year, monthIdx, assigned, category, templates, today),
    [year, monthIdx, assigned, category, templates, today],
  );

  const assignedCount = useMemo(() => days.filter((d) => d.kind === 'assigned').length, [days]);
  const todayCell = days.find((d) => d.isToday) ?? null;

  return {
    monthLabel,
    year,
    monthIdx,
    days,
    category,
    assignedCount,
    todayCell,
    loading,
    error,
    goToMonth,
    goToday,
    reload: load,
  };
}