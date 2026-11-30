import api from '@/lib/api';
import type {
  AttendanceRecord,
  AttendanceType,
  CheckInFormInput,
  CheckInLocation,
  CheckInResult,
} from '@/types/attendance';

async function submitAttendance(
  endpoint: '/attendances/check-in' | '/attendances/check-out',
  input: CheckInFormInput,
  location: CheckInLocation,
): Promise<CheckInResult> {
  const form = new FormData();
  form.append('workType', input.workType);
  form.append('latitude', String(location.latitude));
  form.append('longitude', String(location.longitude));
  form.append('accuracyM', String(Math.round(location.accuracyM)));
  form.append('clientTime', new Date().toISOString());
  form.append('mockLocation', 'false');
  form.append('photo', input.photo);
  if (input.note) form.append('note', input.note);
  if (input.shiftTemplateId) form.append('shiftTemplateId', input.shiftTemplateId);

  const res = await api.post<CheckInResult>(endpoint, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export function checkInRequest(
  input: CheckInFormInput,
  location: CheckInLocation,
): Promise<CheckInResult> {
  return submitAttendance('/attendances/check-in', input, location);
}

export function checkOutRequest(
  input: CheckInFormInput,
  location: CheckInLocation,
): Promise<CheckInResult> {
  return submitAttendance('/attendances/check-out', input, location);
}

export function attendanceRequest(
  type: AttendanceType,
  input: CheckInFormInput,
  location: CheckInLocation,
): Promise<CheckInResult> {
  return type === 'out'
    ? checkOutRequest(input, location)
    : checkInRequest(input, location);
}

export async function getMyAttendances(month: string): Promise<AttendanceRecord[]> {
  const res = await api.get<AttendanceRecord[]>('/me/attendances', { params: { month } });
  return res.data;
}

export interface AttendanceSummary {
  hadir: number;
  totalHariKerja: number;
  menitKerja: number;
  targetMenit: number;
}

export async function getMyAttendanceSummary(month: string): Promise<AttendanceSummary> {
  const res = await api.get<AttendanceSummary>('/me/attendances/summary', { params: { month } });
  return res.data;
}