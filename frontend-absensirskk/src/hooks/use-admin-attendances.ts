'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminAttendances, correctAttendance, reviewAttendance } from '@/lib/api/admin/attendances';
import { getShiftCategories, type ShiftCategory } from '@/lib/api/admin/workhours';
import type { AdminAttendanceRecord } from '@/types/admin-attendance';
import type { AttendanceStatus, WorkType } from '@/types/attendance';
import { getErrorMessage } from '@/lib/errors';
import { notifyAdminNotificationsChanged } from './use-admin-notifications';
import { todayWIB } from '@/lib/date';
import { buildDayRows, filterDayRows, summarizeDayRows } from '@/lib/attendance-recap';

export function useAdminAttendances() {
  // Filter yang dikirim ke server (rentang tanggal + kategori shift)
  const [from, setFrom] = useState(todayWIB());
  const [to, setTo] = useState(todayWIB());
  const [categoryId, setCategoryId] = useState('');

  // Filter di sisi klien (tidak memicu request ulang)
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [workType, setWorkType] = useState<WorkType | ''>('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [records, setRecords] = useState<AdminAttendanceRecord[]>([]);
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

  // Catatan: parameter `flagged` sengaja tidak dikirim ke server. Jika dikirim,
  // record pulang yang tidak bertanda ikut terbuang dan baris tampak "belum pulang".
  // Penyaringan "hanya ditandai" dilakukan di klien setelah masuk/pulang digabung.
  const load = useCallback(async (f: string, t: string, cat: string) => {
    setLoading(true);
    try {
      const data = await getAdminAttendances({
        from: f || undefined,
        to: t || undefined,
        categoryId: cat || undefined,
      });
      setRecords(data);
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memuat rekap absensi.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(from, to, categoryId);
  }, [from, to, categoryId, load]);

  const correct = useCallback(
    async (id: string, newStatus: AttendanceStatus, note?: string) => {
      setActingId(id);
      setMessage(null);
      try {
        await correctAttendance(id, newStatus, note);
        setMessage({ type: 'success', text: 'Data absensi diperbarui.' });
        await load(from, to, categoryId);
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui data.') });
      } finally {
        setActingId(null);
      }
    },
    [from, to, categoryId, load],
  );

  const markReview = useCallback(
    async (id: string, reviewStatus: 'valid' | 'suspicious') => {
      setActingId(id);
      setMessage(null);
      try {
        await reviewAttendance(id, reviewStatus);
        setMessage({
          type: 'success',
          text: reviewStatus === 'valid' ? 'Ditandai valid.' : 'Ditandai mencurigakan.',
        });
        await load(from, to, categoryId);
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal mengubah status review.') });
      } finally {
        setActingId(null);
      }
    },
    [from, to, categoryId, load],
  );

  // Satu baris per pegawai per hari (masuk + pulang), belum terfilter
  const allRows = useMemo(() => buildDayRows(records), [records]);

  // Baris yang tampil setelah filter klien diterapkan
  const rows = useMemo(
    () => filterDayRows(allRows, { search, status, workType, flaggedOnly }),
    [allRows, search, status, workType, flaggedOnly],
  );

  // Ringkasan mengikuti baris yang tampil
  const summary = useMemo(() => summarizeDayRows(rows), [rows]);

  const hasActiveFilters = search.trim() !== '' || status !== '' || workType !== '' || flaggedOnly;

  const resetFilters = useCallback(() => {
    setSearch('');
    setStatus('');
    setWorkType('');
    setFlaggedOnly(false);
  }, []);

  return {
    // filter server
    from,
    to,
    setRange,
    categoryId,
    setCategoryId,
    categories,
    // filter klien
    search,
    setSearch,
    status,
    setStatus,
    workType,
    setWorkType,
    flaggedOnly,
    setFlaggedOnly,
    hasActiveFilters,
    resetFilters,
    // data
    records,
    allRows,
    rows,
    summary,
    loading,
    actingId,
    message,
    correct,
    markReview,
  };
}