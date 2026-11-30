'use client';

import { useEffect, useState } from 'react';
import { getMyWorkLocation } from '@/lib/api/my-work-location';
import { MAX_ALLOWED_DISTANCE_M, RSKK_LAT, RSKK_LNG } from '@/lib/config';

export interface OfficePoint {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

/**
 * backend  : titik diambil dari lokasi kerja pegawai (Admin > Pengaturan).
 * none     : backend menjawab, tetapi pegawai belum punya lokasi kerja.
 * fallback : backend belum menyediakan endpoint / gagal dihubungi, pakai nilai di config.ts.
 */
export type OfficeSource = 'backend' | 'none' | 'fallback';

const FALLBACK_OFFICE: OfficePoint = {
  name: 'RSUD Kesehatan Kerja Jabar',
  latitude: RSKK_LAT,
  longitude: RSKK_LNG,
  radiusMeters: MAX_ALLOWED_DISTANCE_M,
};

export function useMyWorkLocation() {
  const [office, setOffice] = useState<OfficePoint | null>(null);
  const [source, setSource] = useState<OfficeSource>('fallback');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const loc = await getMyWorkLocation();
        if (cancelled) return;
        if (loc) {
          setOffice({
            name: loc.name,
            latitude: Number(loc.latitude),
            longitude: Number(loc.longitude),
            radiusMeters: Number(loc.radiusMeters),
          });
          setSource('backend');
        } else {
          setOffice(null);
          setSource('none');
        }
      } catch {
        if (cancelled) return;
        setOffice(FALLBACK_OFFICE);
        setSource('fallback');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { office, source, loading };
}