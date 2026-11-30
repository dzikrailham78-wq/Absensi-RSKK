import api from '@/lib/api';
import type { AdminAttendanceRecord } from '@/types/admin-attendance';
import type { AttendanceStatus } from '@/types/attendance';

export async function getAdminAttendances(params: {
  date?: string;
  from?: string;
  to?: string;
  flagged?: boolean;
  categoryId?: string;
}): Promise<AdminAttendanceRecord[]> {
  // Satu hari penuh tetap memakai parameter `date` agar kompatibel dengan backend lama.
  const singleDay = params.from && params.to && params.from === params.to ? params.from : undefined;
  const useRange = !params.date && !singleDay;

  const res = await api.get<AdminAttendanceRecord[]>('/admin/attendances', {
    params: {
      date: params.date ?? singleDay,
      from: useRange ? params.from : undefined,
      to: useRange ? params.to : undefined,
      flagged: params.flagged ? 'true' : undefined,
      categoryId: params.categoryId || undefined,
    },
  });
  return res.data;
}

export async function correctAttendance(
  id: string,
  status: AttendanceStatus,
  note?: string,
): Promise<AdminAttendanceRecord> {
  const res = await api.post<AdminAttendanceRecord>(`/admin/attendances/${id}/correct`, { status, note });
  return res.data;
}

export async function reviewAttendance(
  id: string,
  status: 'valid' | 'suspicious',
): Promise<AdminAttendanceRecord> {
  const res = await api.post<AdminAttendanceRecord>(`/admin/attendances/${id}/review`, { status });
  return res.data;
}