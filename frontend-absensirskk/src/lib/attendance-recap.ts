import type { AdminAttendanceRecord } from '@/types/admin-attendance';
import type { AttendanceStatus, WorkType } from '@/types/attendance';

/**
 * Logika rekap absensi admin.
 *
 * Backend mengembalikan satu baris per aksi (check-in / check-out). File ini
 * menggabungkannya menjadi satu baris per pegawai per shift/hari, lalu
 * menyediakan filter dan ringkasan di sisi klien.
 */

export const STATUS_LABEL: Record<AttendanceStatus, string> = {
  ontime: 'Tepat Waktu',
  late: 'Terlambat',
  early_leave: 'Pulang Awal',
  outside_with_note: 'Di Luar Radius',
  incomplete: 'Tidak Lengkap',
};

export const WORK_TYPE_LABEL: Record<WorkType, string> = {
  wfo: 'WFO',
  wfh: 'WFH',
  dinas_luar: 'Dinas Luar',
};

export interface AttendanceDayRow {
  /** ID shift (atau gabungan pegawai + tanggal jika shift tidak ada). */
  key: string;
  /** Tanggal shift, format YYYY-MM-DD. */
  date: string;
  employee: AdminAttendanceRecord['employee'];
  shiftName: string | null;
  checkIn: AdminAttendanceRecord | null;
  checkOut: AdminAttendanceRecord | null;
  /** Semua record milik baris ini (masuk dan pulang). */
  records: AdminAttendanceRecord[];
  /** Mode kerja unik dari record masuk/pulang. */
  workTypes: WorkType[];
  /** Durasi kerja dalam menit; null jika belum ada check-in atau check-out. */
  durationMin: number | null;
  /** True jika ada record yang ditandai sistem/admin dan belum divalidasi. */
  flagged: boolean;
}

export interface RecapFilters {
  /** Cari nama atau NIP. */
  search: string;
  /** Kosong = semua status. Cocok jika status masuk ATAU pulang sama. */
  status: AttendanceStatus | '';
  /** Kosong = semua mode. Cocok jika mode masuk ATAU pulang sama. */
  workType: WorkType | '';
  flaggedOnly: boolean;
}

export interface RecapSummary {
  /** Jumlah baris (pegawai x hari) yang punya catatan presensi. */
  hadir: number;
  /** Check-in berstatus terlambat. */
  terlambat: number;
  /** Check-out berstatus pulang awal. */
  pulangAwal: number;
  /** Ada record berstatus tidak lengkap. */
  tidakLengkap: number;
  /** Ada record yang ditandai (flagged/mencurigakan) dan belum divalidasi. */
  ditandai: number;
}

export const EMPTY_FILTERS: RecapFilters = {
  search: '',
  status: '',
  workType: '',
  flaggedOnly: false,
};

const WIB_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const WIB_TIME = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Jam (HH.mm) dalam WIB, atau '-' jika kosong. */
export function formatTimeWIB(iso: string | null | undefined): string {
  if (!iso) return '-';
  return WIB_TIME.format(new Date(iso)).replace(':', '.');
}

/** Durasi menit menjadi teks, contoh: "8 j 15 m". */
export function formatDuration(min: number | null): string {
  if (min == null || min < 0) return '-';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} m`;
  return `${h} j ${m} m`;
}

/** Apakah satu record perlu perhatian admin (sama dengan logika badge FLAGGED lama). */
export function isFlaggedRecord(r: AdminAttendanceRecord): boolean {
  if (r.reviewStatus === 'suspicious') return true;
  return !!r.integrityFlags && r.reviewStatus !== 'valid';
}

/** Gabungkan record masuk/pulang menjadi satu baris per pegawai per shift. */
export function buildDayRows(records: AdminAttendanceRecord[]): AttendanceDayRow[] {
  const groups = new Map<string, AdminAttendanceRecord[]>();

  for (const r of records) {
    const date = r.employeeShift?.date ?? WIB_DATE.format(new Date(r.serverTime));
    const key = r.employeeShiftId || `${r.employeeId}|${date}`;
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }

  const rows: AttendanceDayRow[] = [];

  for (const [key, list] of groups) {
    const sorted = [...list].sort(
      (a, b) => new Date(a.serverTime).getTime() - new Date(b.serverTime).getTime(),
    );
    const ins = sorted.filter((r) => r.type === 'in');
    const outs = sorted.filter((r) => r.type === 'out');
    // Jika ada lebih dari satu: masuk terawal, pulang terakhir.
    const checkIn = ins[0] ?? null;
    const checkOut = outs[outs.length - 1] ?? null;
    const first = sorted[0];

    const workTypes = Array.from(
      new Set([checkIn?.workType, checkOut?.workType].filter((w): w is WorkType => !!w)),
    );

    const durationMin =
      checkIn && checkOut
        ? Math.round(
            (new Date(checkOut.serverTime).getTime() - new Date(checkIn.serverTime).getTime()) / 60000,
          )
        : null;

    rows.push({
      key,
      date: first.employeeShift?.date ?? WIB_DATE.format(new Date(first.serverTime)),
      employee: first.employee,
      shiftName: first.employeeShift?.template?.name ?? null,
      checkIn,
      checkOut,
      records: sorted,
      workTypes,
      durationMin,
      flagged: sorted.some(isFlaggedRecord),
    });
  }

  // Tanggal terbaru dulu, lalu nama pegawai A-Z.
  rows.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.employee.name.localeCompare(b.employee.name, 'id');
  });

  return rows;
}

/** Terapkan filter pencarian, status, mode kerja, dan "hanya ditandai". */
export function filterDayRows(rows: AttendanceDayRow[], f: RecapFilters): AttendanceDayRow[] {
  const q = f.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (q) {
      const hit =
        row.employee.name.toLowerCase().includes(q) || row.employee.nip.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (f.status) {
      if (row.checkIn?.status !== f.status && row.checkOut?.status !== f.status) return false;
    }
    if (f.workType) {
      if (!row.workTypes.includes(f.workType)) return false;
    }
    if (f.flaggedOnly && !row.flagged) return false;
    return true;
  });
}

/** Hitung ringkasan dari baris yang sedang tampil (sudah terfilter). */
export function summarizeDayRows(rows: AttendanceDayRow[]): RecapSummary {
  const summary: RecapSummary = { hadir: 0, terlambat: 0, pulangAwal: 0, tidakLengkap: 0, ditandai: 0 };

  for (const row of rows) {
    if (row.checkIn || row.checkOut) summary.hadir += 1;
    if (row.checkIn?.status === 'late') summary.terlambat += 1;
    if (row.checkOut?.status === 'early_leave') summary.pulangAwal += 1;
    if (row.records.some((r) => r.status === 'incomplete')) summary.tidakLengkap += 1;
    if (row.flagged) summary.ditandai += 1;
  }

  return summary;
}