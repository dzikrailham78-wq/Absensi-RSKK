import type { AttendanceStatus, WorkType } from '@/types/attendance';

export interface AdminAttendanceRecord {
  id: string;
  employeeId: string;
  employee: { id: string; nip: string; name: string; categoryId: string | null };
  employeeShiftId: string;
  employeeShift?: { date: string; template?: { name: string } | null };
  type: 'in' | 'out';
  workType: WorkType;
  serverTime: string;
  clientTime: string;
  latitude: string;
  longitude: string;
  accuracyM: number;
  distanceM: number;
  status: AttendanceStatus;
  note: string | null;
  integrityFlags: Record<string, unknown> | null;
  reviewStatus: 'valid' | 'suspicious' | null;
  reviewedAt?: string | null;
  photoUrl: string;
  syncedOffline: boolean;
}