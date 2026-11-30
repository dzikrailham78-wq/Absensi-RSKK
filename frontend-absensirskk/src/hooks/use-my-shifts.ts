'use client';
import { todayWIB } from '@/lib/date';

import { useCallback, useEffect, useState } from 'react';
import {
  getMyAvailableTemplates,
  getMyShifts,
  selectMyShift,
  type MyAssignedShift,
  type MyAvailableTemplatesResponse,
} from '@/lib/api/me-shifts';

function getTodayString(): string {
  return todayWIB();
}

export function useMyShifts() {
  const [data, setData] = useState<MyAvailableTemplatesResponse | null>(null);
  const [todayShift, setTodayShift] = useState<MyAssignedShift | null>(null);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const today = getTodayString();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [avail, shifts] = await Promise.all([
        getMyAvailableTemplates(),
        getMyShifts(today, today),
      ]);
      setData(avail);
      setTodayShift(shifts.length > 0 ? shifts[0] : null);
    } catch (err: unknown) {
      // If employee doesn't have category or not logged in yet
      const msg = err instanceof Error ? err.message : 'Gagal memuat opsi shift.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  const chooseShift = useCallback(
    async (templateId: string) => {
      setSelecting(true);
      setError('');
      setSuccessMessage('');
      try {
        const assigned = await selectMyShift(templateId);
        setTodayShift(assigned);
        setSuccessMessage(`Shift ${assigned.template?.name || ''} berhasil dipilih untuk hari ini.`);
        return assigned;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal memilih shift.';
        setError(msg);
        throw err;
      } finally {
        setSelecting(false);
      }
    },
    [],
  );

  return {
    category: data?.category,
    templates: data?.templates ?? [],
    workLocation: data?.workLocation,
    todayShift,
    loading,
    selecting,
    error,
    successMessage,
    reload: load,
    chooseShift,
  };
}