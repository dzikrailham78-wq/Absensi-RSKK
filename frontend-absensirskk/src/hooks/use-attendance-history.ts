'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMyAttendances, getMyAttendanceSummary, type AttendanceSummary } from '@/lib/api/attendance';
import { getMyLeaves } from '@/lib/api/leaves';
import { isDutyRecord, leaveTypeLabel } from '@/lib/leave-labels';
import type { AttendanceRecord, AttendanceStatus } from '@/types/attendance';
import type { LeaveRequest } from '@/types/leave';

export type HistoryItem =
  | { kind: 'attendance'; id: string; at: string; record: AttendanceRecord }
  | { kind: 'leave'; id: string; at: string; record: LeaveRequest };

const STATUS_LABEL: Record<AttendanceStatus, string> = {
  ontime: 'Tepat Waktu',
  late: 'Terlambat',
  early_leave: 'Pulang Cepat',
  outside_with_note: 'Di Luar Radius (Catatan)',
  incomplete: 'Belum Lengkap',
};

export function attendanceStatusLabel(status: AttendanceStatus): string {
  return STATUS_LABEL[status] || status;
}

function currentMonthIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function useAttendanceHistory() {
  const [month, setMonth] = useState(currentMonthIso());
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (m: string) => {
    setLoading(true);
    setError('');
    try {
      const [attendances, leaves, sum] = await Promise.all([
        getMyAttendances(m).catch(() => []),
        getMyLeaves().catch(() => []),
        getMyAttendanceSummary(m).catch(() => null),
      ]);

      setSummary(sum);

      const attendanceItems: HistoryItem[] = attendances.map((r) => ({
        kind: 'attendance' as const,
        id: r.id,
        at: r.serverTime,
        record: r,
      }));

      // Filter leaves that fall into this month or recent
      const leaveItems: HistoryItem[] = leaves.map((r) => ({
        kind: 'leave' as const,
        id: r.id,
        at: r.updatedAt || r.createdAt,
        record: r,
      }));

      const merged = [...attendanceItems, ...leaveItems].sort(
        (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
      );
      setItems(merged);
    } catch {
      setError('Gagal memuat riwayat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(month);
  }, [month, load]);

  return { month, setMonth, items, summary, loading, error, reload: () => load(month) };
}

export { isDutyRecord, leaveTypeLabel };