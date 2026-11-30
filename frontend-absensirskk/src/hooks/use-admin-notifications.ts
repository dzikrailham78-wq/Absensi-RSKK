'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { todayWIB } from '@/lib/date';
import { getAllLeaves } from '@/lib/api/admin/leaves';
import { getAdminDailyReports } from '@/lib/api/admin/daily-reports';
import { getAdminAttendances } from '@/lib/api/admin/attendances';
import { dutyTypeLabel, isDutyRecord, leaveTypeLabel } from '@/lib/leave-labels';
import type { NotificationItem } from './use-notifications';

export type AdminNotificationCategory = 'leave' | 'duty' | 'report' | 'flag';

export interface AdminNotificationItem extends NotificationItem {
  category: AdminNotificationCategory;
}

export interface AdminNotificationCounts {
  total: number;
  leave: number;
  duty: number;
  report: number;
  flag: number;
}

const REFRESH_EVENT = 'admin-notifications:refresh';

/** Panggil setelah admin menyetujui/menolak pengajuan agar badge notifikasi langsung ter-update. */
export function notifyAdminNotificationsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REFRESH_EVENT));
  }
}

const todayIso = () => todayWIB();

interface UseAdminNotificationsOptions {
  enabled?: boolean;
  pollMs?: number;
}

export function useAdminNotifications(options: UseAdminNotificationsOptions = {}) {
  const { enabled = true, pollMs = 30000 } = options;
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    try {
      const [leavesRes, reportsRes, flaggedRes] = await Promise.allSettled([
        getAllLeaves(),
        getAdminDailyReports({ date: todayIso() }),
        getAdminAttendances({ flagged: true }),
      ]);

      const allFailed =
        leavesRes.status === 'rejected' &&
        reportsRes.status === 'rejected' &&
        flaggedRes.status === 'rejected';

      if (allFailed) {
        setError('Gagal memuat notifikasi.');
        return;
      }

      const leaves = leavesRes.status === 'fulfilled' ? leavesRes.value : [];
      const dailyReports =
        reportsRes.status === 'fulfilled' ? reportsRes.value : { reports: [], notSubmitted: [] };
      const flagged = flaggedRes.status === 'fulfilled' ? flaggedRes.value : [];

      const leaveItems: AdminNotificationItem[] = leaves
        .filter((lv) => lv.status === 'PENDING')
        .map((lv) => {
          const duty = isDutyRecord(lv);
          const typeName = duty
            ? `Dinas Luar (${dutyTypeLabel(lv.type)})`
            : leaveTypeLabel(lv.type);
          return {
            id: `leave-${lv.id}`,
            category: duty ? 'duty' : 'leave',
            at: lv.createdAt,
            icon: duty ? '🚗' : '⏳',
            text: `${lv.employeeName} (${lv.nip}) mengajukan ${typeName}, menunggu konfirmasi Anda.`,
            href: duty ? '/admin/duty' : '/admin/leaves',
          };
        });

      const reportItems: AdminNotificationItem[] = dailyReports.reports
        .filter((r) => r.status === 'PENDING')
        .map((r) => ({
          id: `report-${r.id}`,
          category: 'report',
          at: r.createdAt,
          icon: '📝',
          text: `${r.employee.name} (${r.employee.nip}) mengirim laporan harian, menunggu verifikasi.`,
          href: '/admin/daily-reports',
        }));

      const flagItems: AdminNotificationItem[] = flagged
        .filter((a) => a.reviewStatus !== 'valid' && a.reviewStatus !== 'suspicious')
        .map((a) => ({
          id: `flag-${a.id}`,
          category: 'flag',
          at: a.serverTime,
          icon: '🚩',
          text: `Absensi ${a.employee.name} (${a.employee.nip}) ditandai sistem, perlu ditinjau.`,
          href: '/admin/rekap',
        }));

      const all = [...leaveItems, ...reportItems, ...flagItems].sort(
        (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
      );
      setItems(all);
    } catch {
      setError('Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    load();

    const onFocus = () => load();
    const onCustomRefresh = () => load();
    window.addEventListener('focus', onFocus);
    window.addEventListener(REFRESH_EVENT, onCustomRefresh);

    const timer = pollMs > 0 ? window.setInterval(load, pollMs) : null;

    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(REFRESH_EVENT, onCustomRefresh);
      if (timer !== null) window.clearInterval(timer);
    };
  }, [enabled, pollMs, load]);

  const counts = useMemo<AdminNotificationCounts>(() => {
    let leave = 0;
    let duty = 0;
    let report = 0;
    let flag = 0;
    for (const item of items) {
      if (item.category === 'leave') leave++;
      else if (item.category === 'duty') duty++;
      else if (item.category === 'report') report++;
      else if (item.category === 'flag') flag++;
    }
    return { total: items.length, leave, duty, report, flag };
  }, [items]);

  return { items, counts, loading, error, reload: load };
}
