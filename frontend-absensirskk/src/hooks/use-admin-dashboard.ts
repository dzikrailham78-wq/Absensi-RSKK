'use client';
import { todayWIB } from '@/lib/date';

import { useCallback, useEffect, useState } from 'react';
import { getDashboardStats, type DashboardFilter } from '@/lib/api/admin/dashboard';
import type { DashboardStats } from '@/types/admin-dashboard';

export function useAdminDashboard() {
  const [filter, setFilter] = useState<DashboardFilter>({});
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (f: DashboardFilter) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats(f);
      setStats(data);
    } catch {
      setError('Gagal memuat statistik dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  const setToday = () => setFilter({ date: todayWIB() });
  const reset = () => setFilter({});

  return { filter, setFilter, stats, loading, error, setToday, reset, reload: () => load(filter) };
}