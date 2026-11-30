'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllLeaves } from '@/lib/api/admin/leaves';
import { isDutyRecord } from '@/lib/leave-labels';
import type { LeaveRequest } from '@/types/leave';

export type LeaveCategory = 'cuti' | 'sakit' | 'izin' | 'dinas';

interface EmployeeStat {
  nip: string;
  employeeName: string;
  cutiDays: number;
  sakitDays: number;
  izinDays: number;
  dinasDays: number;
}

function categorize(lv: LeaveRequest): LeaveCategory {
  if (isDutyRecord(lv)) return 'dinas';
  const t = lv.type.toLowerCase();
  if (t.includes('sakit') || t === 'sick') return 'sakit';
  if (t.includes('cuti') || t === 'vacation') return 'cuti';
  return 'izin';
}

function dayCount(lv: Pick<LeaveRequest, 'startDate' | 'endDate'>): number {
  const start = new Date(`${lv.startDate}T00:00:00`).getTime();
  const end = new Date(`${lv.endDate}T00:00:00`).getTime();
  if (!start || !end || end < start) return 1;
  return Math.round((end - start) / 86_400_000) + 1;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function useAdminReports() {
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [month, setMonth] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<LeaveCategory | ''>('');
  const [search, setSearch] = useState('');

  const [allLeaves, setAllLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllLeaves();
      setAllLeaves(data.filter((lv) => lv.status === 'APPROVED'));
    } catch {
      setError('Gagal memuat data laporan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return allLeaves.filter((lv) => {
      const d = new Date(`${lv.startDate}T00:00:00`);
      if (year && String(d.getFullYear()) !== year) return false;
      if (month && String(d.getMonth() + 1) !== month) return false;
      const cat = categorize(lv);
      if (typeFilter && cat !== typeFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        if (!lv.employeeName.toLowerCase().includes(s) && !lv.nip.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [allLeaves, year, month, typeFilter, search]);

  const employeeStats = useMemo<EmployeeStat[]>(() => {
    const map = new Map<string, EmployeeStat>();
    filtered.forEach((lv) => {
      const key = lv.nip;
      if (!map.has(key)) {
        map.set(key, { nip: lv.nip, employeeName: lv.employeeName, cutiDays: 0, sakitDays: 0, izinDays: 0, dinasDays: 0 });
      }
      const stat = map.get(key)!;
      const days = dayCount(lv);
      const cat = categorize(lv);
      if (cat === 'cuti') stat.cutiDays += days;
      else if (cat === 'sakit') stat.sakitDays += days;
      else if (cat === 'izin') stat.izinDays += days;
      else stat.dinasDays += days;
    });
    return Array.from(map.values()).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
  }, [filtered]);

  const totals = useMemo(
    () =>
      employeeStats.reduce(
        (acc, s) => ({
          cuti: acc.cuti + s.cutiDays,
          sakit: acc.sakit + s.sakitDays,
          izin: acc.izin + s.izinDays,
          dinas: acc.dinas + s.dinasDays,
        }),
        { cuti: 0, sakit: 0, izin: 0, dinas: 0 },
      ),
    [employeeStats],
  );

  return {
    year, setYear, month, setMonth, typeFilter, setTypeFilter, search, setSearch,
    employeeStats, totals, loading, error, MONTHS,
  };
}