'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getMyDailyReports,
  createDailyReport,
  updateDailyReport,
  deleteDailyReport,
  type DailyReportInput,
} from '@/lib/api/daily-reports';
import type { DailyReport } from '@/types/daily-report';
import { getErrorMessage } from '@/lib/errors';

function currentMonthIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function useDailyReports() {
  const [month, setMonth] = useState(currentMonthIso());
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async (m: string) => {
    setLoading(true);
    try {
      const data = await getMyDailyReports(m);
      setReports(data);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat laporan harian.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(month);
  }, [month, load]);

  const submit = useCallback(
    async (input: DailyReportInput) => {
      setSubmitting(true);
      setMessage(null);
      try {
        await createDailyReport(input);
        setMessage({ type: 'success', text: 'Laporan harian berhasil dikirim.' });
        await load(month);
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal mengirim laporan.') });
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [month, load],
  );

  const update = useCallback(
    async (id: string, input: Partial<DailyReportInput>) => {
      setSubmitting(true);
      setMessage(null);
      try {
        await updateDailyReport(id, input);
        setMessage({ type: 'success', text: 'Laporan harian berhasil diperbarui.' });
        await load(month);
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui laporan.') });
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [month, load],
  );

  const remove = useCallback(
    async (id: string) => {
      setSubmitting(true);
      setMessage(null);
      try {
        await deleteDailyReport(id);
        setMessage({ type: 'success', text: 'Laporan dihapus.' });
        await load(month);
      } catch {
        setMessage({ type: 'error', text: 'Gagal menghapus laporan (mungkin sudah diverifikasi admin).' });
      } finally {
        setSubmitting(false);
      }
    },
    [month, load],
  );

  return { month, setMonth, reports, loading, submitting, message, submit, update, remove, reload: () => load(month) };
}
