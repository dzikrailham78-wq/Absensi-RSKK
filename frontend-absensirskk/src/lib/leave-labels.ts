
import type { LeaveRequest } from '@/types/leave';

const LEAVE_TYPE_LABELS: Record<string, string> = {
  SICK: 'Sakit (Surat Dokter)',
  sakit: 'Sakit (Surat Dokter)',
  VACATION: 'Cuti Tahunan',
  cuti: 'Cuti Tahunan',
  MATERNITY: 'Melahirkan',
  OTHER: 'Izin Keperluan Pribadi',
  izin: 'Izin Keperluan Pribadi',
  dinas_luar: 'Dinas Luar',
  masuk_dinas: 'Masuk - Dinas',
  dinas_masuk: 'Dinas - Masuk',
  dinas_full: 'Dinas Full',
  dinas_libur: 'Dinas Hari Libur',
};

const DUTY_TYPE_LABELS: Record<string, string> = {
  masuk_dinas: 'Masuk - Dinas (Pagi RSKK, Siang Dinas)',
  dinas_masuk: 'Dinas - Masuk (Pagi Dinas, Siang RSKK)',
  dinas_full: 'Dinas Full (Seharian Penuh)',
  dinas_libur: 'Dinas Hari Libur (Weekend/Tanggal Merah)',
};

export function leaveTypeLabel(type: string): string {
  return LEAVE_TYPE_LABELS[type] || type || 'Izin/Cuti';
}

export function dutyTypeLabel(type?: string | null): string {
  if (!type) return 'Dinas Luar';
  return DUTY_TYPE_LABELS[type] || 'Dinas Luar';
}

export function isDutyRecord(x: Pick<LeaveRequest, 'type' | 'reason'>): boolean {
  const t = String(x?.type || '').toLowerCase();
  const r = String(x?.reason || '').toLowerCase();
  return (
    t.includes('dinas') ||
    r.includes('[masuk - dinas]') ||
    r.includes('[dinas - masuk]') ||
    r.includes('[dinas full]') ||
    r.includes('[dinas hari libur]') ||
    r.includes('lokasi:')
  );
}

export function parseDutyReason(reason?: string | null): {
  location: string;
  agenda: string;
  time: string;
  latitude: number | null;
  longitude: number | null;
} {
  const raw = String(reason || '');
  const gpsMatch = raw.match(/\[GPS:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\]/i);
  const latitude = gpsMatch && Number.isFinite(Number(gpsMatch[1])) ? Number(gpsMatch[1]) : null;
  const longitude = gpsMatch && Number.isFinite(Number(gpsMatch[2])) ? Number(gpsMatch[2]) : null;
  const r = raw.replace(/\s*\[GPS:[^\]]+\]/gi, '').trim();

  const location = r.match(/Lokasi:\s*([^|]+)\|/i)?.[1]?.trim() || '-';
  const time = r.match(/\((\d{2}:\d{2}\s*-\s*\d{2}:\d{2}\s*WIB)\)/i)?.[1] || '-';
  const agenda =
    r
      .match(/\|\s*([\s\S]*?)\s*\(\d{2}:\d{2}\s*-\s*\d{2}:\d{2}\s*WIB\)/i)?.[1]
      ?.trim() ||
    r.replace(/^\[[^\]]+\]\s*/, '').trim() ||
    '-';
  return { location, agenda, time, latitude, longitude };
}

function parseDateOnly(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };

export function formatLeaveDateRange(x: Pick<LeaveRequest, 'startDate' | 'endDate'>): string {
  const start = parseDateOnly(x.startDate);
  const end = parseDateOnly(x.endDate);
  if (!start && !end) return '-';
  const f = (d: Date | null) => (d ? d.toLocaleDateString('id-ID', DATE_FORMAT) : '-');
  if (start && end && start.getTime() !== end.getTime()) return `${f(start)} s/d ${f(end)}`;
  return f(start || end);
}

export function calculateLeaveDuration(x: Pick<LeaveRequest, 'startDate' | 'endDate'>): string {
  const start = parseDateOnly(x.startDate)?.getTime() ?? 0;
  const end = parseDateOnly(x.endDate)?.getTime() ?? 0;
  if (!start || !end || end < start) return '1 Hari';
  const days = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return `${Math.max(1, days)} Hari`;
}