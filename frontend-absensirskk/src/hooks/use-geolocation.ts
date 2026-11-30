'use client';

import { useCallback, useRef, useState } from 'react';
import type { GeoCoords, GeofenceState } from '@/types/attendance';
import type { OfficePoint } from '@/hooks/use-my-work-location';
import type { WorkType } from '@/types/attendance';


function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000; 
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function isRadiusEnforced(workType: WorkType): boolean {
  return workType === 'wfo';
}

const GEO_ERROR_MESSAGES: Record<number, string> = {
  1: 'Izin lokasi ditolak. Izinkan akses lokasi pada browser lalu coba lagi.',
  2: 'Lokasi tidak tersedia. Pastikan GPS/perangkat lokasi aktif.',
  3: 'Permintaan GPS timeout. Coba cek lokasi lagi.',
};

const HIGH_ACCURACY_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 10000,
};

const FALLBACK_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10000,
  maximumAge: 30000,
};

export function useGeolocation(
  workType: WorkType,
  office: OfficePoint | null,
  enforceRadiusOverride?: boolean,
) {
  const [state, setState] = useState<GeofenceState>({ status: 'idle' });
  const watchIdRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const resolvePosition = useCallback(
    (position: GeolocationPosition) => {
      const coords: GeoCoords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: Number.isFinite(position.coords.accuracy)
          ? position.coords.accuracy
          : null,
      };

      if (!office) {
        setState({
          status: 'unavailable',
          reason: 'Lokasi kerja Anda belum ditetapkan. Hubungi admin untuk mengaturnya.',
        });
        return;
      }

      const distanceM = calculateDistance(
        office.latitude,
        office.longitude,
        coords.latitude,
        coords.longitude,
      );
      const radiusEnforced =
        enforceRadiusOverride !== undefined
          ? enforceRadiusOverride
          : isRadiusEnforced(workType);
      const withinRadius = radiusEnforced
        ? distanceM <= office.radiusMeters
        : true;

      setState({
        status: 'resolved',
        coords,
        distanceM: Math.round(distanceM),
        withinRadius,
        radiusEnforced,
      });
    },
    [workType, office, enforceRadiusOverride],
  );

  const handleError = useCallback((error: GeolocationPositionError) => {
    const reason = GEO_ERROR_MESSAGES[error.code] || 'Gagal mendapatkan lokasi GPS.';
    if (error.code === 1) setState({ status: 'denied', reason });
    else if (error.code === 2) setState({ status: 'unavailable', reason });
    else setState({ status: 'timeout', reason });
  }, []);

  const checkLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState({ status: 'unsupported' });
      return;
    }
    const reqId = ++requestIdRef.current;
    setState({ status: 'locating' });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (reqId === requestIdRef.current) resolvePosition(pos);
      },
      (err) => {
        if (reqId !== requestIdRef.current) return;
        // Jika akurasi tinggi timeout / tidak tersedia (mis. di dalam gedung atau PC tanpa GPS),
        // otomatis fallback ke lokasi jaringan/Wi-Fi.
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(
            (fallbackPos) => {
              if (reqId === requestIdRef.current) resolvePosition(fallbackPos);
            },
            (fallbackErr) => {
              if (reqId === requestIdRef.current) handleError(fallbackErr);
            },
            FALLBACK_OPTIONS,
          );
          return;
        }
        handleError(err);
      },
      HIGH_ACCURACY_OPTIONS,
    );
  }, [resolvePosition, handleError]);

  const startWatching = useCallback(() => {
    if (!navigator.geolocation) {
      setState({ status: 'unsupported' });
      return;
    }
    stopWatching();
    watchIdRef.current = navigator.geolocation.watchPosition(
      resolvePosition,
      (err) => {
        if (err.code === 2 || err.code === 3) {
          stopWatching();
          watchIdRef.current = navigator.geolocation.watchPosition(
            resolvePosition,
            handleError,
            FALLBACK_OPTIONS,
          );
          return;
        }
        handleError(err);
      },
      HIGH_ACCURACY_OPTIONS,
    );
  }, [resolvePosition, handleError, stopWatching]);

  return { state, checkLocation, startWatching, stopWatching };
}