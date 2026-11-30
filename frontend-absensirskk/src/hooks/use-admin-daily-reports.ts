'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getAdminDailyReports,
  verifyDailyReport,
  rejectDailyReport,
} from '@/lib/api/admin/daily-reports';
import { getShiftCategories, type ShiftCategory } from '@/lib/api/admin/workhours';
import type { AdminDailyReport, EmployeeSummary } from '@/types/admin-daily-report';
import { getErrorMessage } from '@/lib/errors';
import { notifyAdminNotificationsChanged } from './use-admin-notifications';
import { todayWIB } from '@/lib/date';

export function useAdminDailyReports() {
  const [from, setFrom] = useState(todayWIB());
  const [to, setTo] = useState(todayWIB());
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [reports, setReports] = useState<AdminDailyReport[]>([]);
  const [notSubmitted, setNotSubmitted] = useState<EmployeeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const setRange = useCallback((f: string, t: string) => {
    setFrom(f);
    setTo(t);
  }, []);

  useEffect(() => {
    getShiftCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async (f: string, t: string, cat: string) => {
    setLoading(true);
    try {
      const result = await getAdminDailyReports({
        from: f || undefined,
        to: t || undefined,
        categoryId: cat || undefined,
      });
      setReports(result.reports);
      setNotSubmitted(result.notSubmitted);
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memuat laporan harian.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(from, to, categoryId);
  }, [from, to, categoryId, load]);

  const verify = useCallback(
    async (id: string) => {
      setActingId(id);
      setMessage(null);
      try {
        await verifyDailyReport(id);
        setMessage({ type: 'success', text: 'Laporan diverifikasi.' });
        await load(from, to, categoryId);
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memverifikasi laporan.') });
      } finally {
        setActingId(null);
      }
    },
    [from, to, categoryId, load],
  );

  const reject = useCallback(
    async (id: string, reason?: string) => {
      setActingId(id);
      setMessage(null);
      try {
        await rejectDailyReport(id, reason);
        setMessage({ type: 'success', text: 'Laporan ditolak.' });
        await load(from, to, categoryId);
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal menolak laporan.') });
      } finally {
        setActingId(null);
      }
    },
    [from, to, categoryId, load],
  );

  return {
    from,
    to,
    setRange,
    categoryId,
    setCategoryId,
    categories,
    reports,
    notSubmitted,
    loading,
    actingId,
    message,
    verify,
    reject,
  };
}