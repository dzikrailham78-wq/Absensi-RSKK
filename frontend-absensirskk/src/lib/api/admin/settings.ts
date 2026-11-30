import api from '@/lib/api';
import type { AttendanceSettings } from '@/types/attendance-settings';

export async function getAttendanceSettings(): Promise<AttendanceSettings> {
  const res = await api.get<AttendanceSettings>('/settings/attendance');
  return res.data;
}

export interface UpdateAttendanceSettingsPayload {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
}

export async function updateAttendanceSettings(
  payload: UpdateAttendanceSettingsPayload,
): Promise<{ message: string }> {
  const res = await api.patch<{ message: string }>('/settings/attendance', payload);
  return res.data;
}