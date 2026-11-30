export type FindingSeverity = 'high' | 'medium' | 'info';

export interface IntegrityFinding {
  key: string;
  label: string;
  severity: FindingSeverity;
}

const KNOWN_KEYS = new Set([
  'mockLocation',
  'mockApps',
  'speedAnomaly',
  'integrityFailed',
  'timeDrift',
  'accuracyZero',
  'integritySkipped',
  'integrityVerdict',
  'offlineSync',
]);

/**
 * Menerjemahkan `integrityFlags` dari backend menjadi alasan yang mudah dibaca admin.
 * Hanya flag yang aktif (bernilai true/terisi) yang dikembalikan.
 */
export function describeIntegrityFlags(
  flags: Record<string, unknown> | null | undefined,
): IntegrityFinding[] {
  if (!flags) return [];
  const out: IntegrityFinding[] = [];

  if (flags.mockLocation === true) {
    out.push({ key: 'mockLocation', severity: 'high', label: 'Lokasi palsu (mock location) terdeteksi' });
  }

  if (Array.isArray(flags.mockApps) && flags.mockApps.length > 0) {
    out.push({
      key: 'mockApps',
      severity: 'high',
      label: `Aplikasi lokasi palsu terdeteksi: ${flags.mockApps.join(', ')}`,
    });
  }

  const speed = flags.speedAnomaly as { kmh?: number } | undefined;
  if (speed && typeof speed === 'object') {
    const kmh = typeof speed.kmh === 'number' ? `~${Math.round(speed.kmh)} km/jam` : 'tidak wajar';
    out.push({
      key: 'speedAnomaly',
      severity: 'high',
      label: `Perpindahan tidak wajar dari absensi sebelumnya (${kmh})`,
    });
  }

  if (flags.integrityFailed === true) {
    out.push({ key: 'integrityFailed', severity: 'high', label: 'Verifikasi integritas perangkat gagal' });
  }

  if (flags.timeDrift === true) {
    out.push({ key: 'timeDrift', severity: 'medium', label: 'Jam perangkat berbeda jauh dari jam server' });
  }

  if (flags.accuracyZero === true) {
    out.push({ key: 'accuracyZero', severity: 'medium', label: 'Akurasi GPS tercatat 0 m (tidak wajar)' });
  }

  if (flags.integritySkipped === true) {
    out.push({ key: 'integritySkipped', severity: 'info', label: 'Verifikasi integritas perangkat dilewati' });
  }

  if (typeof flags.integrityVerdict === 'string' && flags.integrityVerdict) {
    out.push({
      key: 'integrityVerdict',
      severity: 'info',
      label: `Hasil verifikasi perangkat: ${flags.integrityVerdict}`,
    });
  }

  if (flags.offlineSync === true) {
    out.push({ key: 'offlineSync', severity: 'info', label: 'Dikirim dari antrean offline' });
  }

  // Flag baru dari backend yang belum dikenal: tetap ditampilkan agar tidak tersembunyi
  for (const [key, value] of Object.entries(flags)) {
    if (KNOWN_KEYS.has(key) || !value) continue;
    out.push({ key, severity: 'info', label: `Flag: ${key}` });
  }

  return out;
}