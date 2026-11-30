'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMyLeaves } from '@/lib/api/leaves';
import { getMyDailyReports } from '@/lib/api/daily-reports';
import { todayWIB } from '@/lib/date';
import {
  dutyTypeLabel,
  formatLeaveDateRange,
  isDutyRecord,
  leaveTypeLabel,
} from '@/lib/leave-labels';
import type { LeaveRequest } from '@/types/leave';
import type { DailyReport } from '@/types/daily-report';

export type EmployeeNotificationStatus = 'approved' | 'rejected' | 'pending';

export interface NotificationItem {
  id: string;
  key?: string;
  at: string;
  icon: string;
  text: string;
  href: string;
  status?: EmployeeNotificationStatus;
  unread?: boolean;
}

const REFRESH_EVENT = 'employee-notifications:refresh';
const STORAGE_PREFIX = 'rskk:emp-notif-seen:';

export function notifyEmployeeNotificationsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REFRESH_EVENT));
  }
}

function readSeenKeys(storageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function writeSeenKeys(storageKey: string, keys: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    // Simpan maksimal 200 key terbaru agar localStorage tetap ringan
    const arr = Array.from(keys).slice(-200);
    localStorage.setItem(storageKey, JSON.stringify(arr));
  } catch {
    // Abaikan jika quota penuh
  }
}

function buildLeaveNotifications(leaves: LeaveRequest[]): NotificationItem[] {
  return leaves.map((x): NotificationItem => {
    const duty = isDutyRecord(x);
    const href = duty ? '/duty' : '/leave';
    const typeName = duty
      ? `Dinas Luar (${dutyTypeLabel(x.type)})`
      : leaveTypeLabel(x.type);
    const range = formatLeaveDateRange(x);

    if (x.status === 'APPROVED') {
      return {
        id: `leave-${x.id}`,
        key: `leave-${x.id}:APPROVED`,
        at: x.updatedAt || x.createdAt,
        icon: duty ? '🚗' : '✅',
        status: 'approved',
        text: `Pengajuan ${typeName} (${range}) Anda telah DISETUJUI oleh Admin RSKK.`,
        href,
      };
    }
    if (x.status === 'REJECTED') {
      return {
        id: `leave-${x.id}`,
        key: `leave-${x.id}:REJECTED`,
        at: x.updatedAt || x.createdAt,
        icon: '❌',
        status: 'rejected',
        text: `Pengajuan ${typeName} (${range}) Anda DITOLAK.${x.rejectionReason ? ` Alasan: "${x.rejectionReason}"` : ''}`,
        href,
      };
    }
    return {
      id: `leave-${x.id}`,
      key: `leave-${x.id}:PENDING`,
      at: x.createdAt,
      icon: duty ? '🚗' : '⏳',
      status: 'pending',
      text: `Pengajuan ${typeName} (${range}) berhasil dikirim. Menunggu verifikasi Admin.`,
      href,
    };
  });
}

function buildReportNotifications(reports: DailyReport[]): NotificationItem[] {
  return reports
    .filter((r) => r.status === 'VERIFIED' || r.status === 'REJECTED')
    .map((r): NotificationItem => {
      if (r.status === 'VERIFIED') {
        return {
          id: `report-${r.id}`,
          key: `report-${r.id}:VERIFIED`,
          at: r.updatedAt || r.createdAt,
          icon: '📝',
          status: 'approved',
          text: `Laporan harian "${r.title}" (${r.date}) telah TERVERIFIKASI oleh Admin.`,
          href: '/daily-report',
        };
      }
      return {
        id: `report-${r.id}`,
        key: `report-${r.id}:REJECTED`,
        at: r.updatedAt || r.createdAt,
        icon: '❌',
        status: 'rejected',
        text: `Laporan harian "${r.title}" (${r.date}) DITOLAK.${r.rejectionReason ? ` Alasan: "${r.rejectionReason}"` : ''}`,
        href: '/daily-report',
      };
    });
}

interface UseNotificationsOptions {
  enabled?: boolean;
  pollMs?: number;
  userKey?: string;
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { enabled = true, pollMs = 30000, userKey = 'default' } = options;
  const storageKey = `${STORAGE_PREFIX}${userKey}`;

  const [rawItems, setRawItems] = useState<NotificationItem[]>([]);
  const [seenKeys, setSeenKeys] = useState<Set<string>>(() => readSeenKeys(storageKey));
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  useEffect(() => {
    setSeenKeys(readSeenKeys(storageKey));
  }, [storageKey]);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading((prev) => (rawItems.length === 0 ? true : prev));
    setError('');
    try {
      const currentMonth = todayWIB().slice(0, 7);
      const [leavesRes, reportsRes] = await Promise.allSettled([
        getMyLeaves(),
        getMyDailyReports(currentMonth),
      ]);

      if (leavesRes.status === 'rejected' && reportsRes.status === 'rejected') {
        setError('Gagal memuat notifikasi.');
        return;
      }

      const leaves = leavesRes.status === 'fulfilled' ? leavesRes.value : [];
      const reports = reportsRes.status === 'fulfilled' ? reportsRes.value : [];

      const merged = [
        ...buildLeaveNotifications(leaves),
        ...buildReportNotifications(reports),
      ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

      setRawItems(merged);
    } catch {
      setError('Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  }, [enabled, rawItems.length]);

  useEffect(() => {
    if (!enabled) return;
    load();
  }, [enabled, load]);

  useEffect(() => {
    if (!enabled || pollMs <= 0) return;
    const timer = setInterval(load, pollMs);
    return () => clearInterval(timer);
  }, [enabled, pollMs, load]);

  useEffect(() => {
    if (!enabled) return;
    const onRefresh = () => {
      setSeenKeys(readSeenKeys(storageKey));
      load();
    };
    const onFocus = () => load();
    window.addEventListener(REFRESH_EVENT, onRefresh);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener(REFRESH_EVENT, onRefresh);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, load, storageKey]);

  const items = useMemo(
    () =>
      rawItems.map((item) => {
        // Hanya notifikasi hasil keputusan admin (disetujui/ditolak) yang dihitung belum dibaca
        const isDecision = item.status === 'approved' || item.status === 'rejected';
        const unread = isDecision && !!item.key && !seenKeys.has(item.key);
        return { ...item, unread };
      }),
    [rawItems, seenKeys],
  );

  const unreadCount = useMemo(
    () => items.filter((i) => i.unread).length,
    [items],
  );

  const markRead = useCallback(
    (key?: string) => {
      if (!key) return;
      const next = readSeenKeys(storageKey);
      if (next.has(key)) return;
      next.add(key);
      writeSeenKeys(storageKey, next);
      setSeenKeys(next);
      notifyEmployeeNotificationsChanged();
    },
    [storageKey],
  );

  const markAllRead = useCallback(() => {
    const next = readSeenKeys(storageKey);
    rawItems.forEach((item) => {
      if (item.key && (item.status === 'approved' || item.status === 'rejected')) {
        next.add(item.key);
      }
    });
    writeSeenKeys(storageKey, next);
    setSeenKeys(next);
    notifyEmployeeNotificationsChanged();
  }, [rawItems, storageKey]);

  return { items, unreadCount, loading, error, reload: load, markRead, markAllRead };
}
