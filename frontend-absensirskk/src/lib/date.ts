/**
 * Helper tanggal berbasis WIB (Asia/Jakarta).
 *
 * Jangan pakai `new Date().toISOString().split('T')[0]` untuk "hari ini":
 * itu tanggal UTC, sehingga pukul 00:00-06:59 WIB hasilnya masih "kemarin".
 */

const WIB_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function todayWIB(): string {
  return WIB_FORMATTER.format(new Date());
}

/** Format objek Date (jam lokal browser) menjadi YYYY-MM-DD tanpa konversi ke UTC. */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Geser tanggal YYYY-MM-DD sebanyak `days` hari.
 * Murni aritmetika kalender, jadi tidak terpengaruh zona waktu.
 */
export function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Tanggal 1 pada bulan yang sama dengan `iso` (YYYY-MM-DD). */
export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** Tampilan singkat tanggal YYYY-MM-DD, contoh: "24 Nov 2026". */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}