import api from '@/lib/api';
import type { AdminDailyReportsResult } from '@/types/admin-daily-report';

export async function getAdminDailyReports(params: {
  date?: string;
  from?: string;
  to?: string;
  categoryId?: string;
}): Promise<AdminDailyReportsResult> {
  // Satu hari penuh tetap memakai parameter `date` agar kompatibel dengan backend lama
  // dan agar daftar "Belum Lapor" ikut dihitung.
  const singleDay = params.from && params.to && params.from === params.to ? params.from : undefined;
  const useRange = !params.date && !singleDay;

  const res = await api.get<AdminDailyReportsResult>('/admin/daily-reports', {
    params: {
      date: params.date ?? singleDay,
      from: useRange ? params.from : undefined,
      to: useRange ? params.to : undefined,
      categoryId: params.categoryId || undefined,
    },
  });
  return res.data;
}

export async function verifyDailyReport(id: string) {
  const res = await api.patch(`/admin/daily-reports/${id}/verify`);
  return res.data;
}

export async function rejectDailyReport(id: string, reason?: string) {
  const res = await api.patch(`/admin/daily-reports/${id}/reject`, { reason });
  return res.data;
}