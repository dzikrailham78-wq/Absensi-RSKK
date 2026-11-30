'use client';

import { useCallback, useState } from 'react';
import { attendanceRequest } from '@/lib/api/attendance';
import type { AttendanceType, CheckInFormInput, CheckInResult } from '@/types/attendance';

type Status = 'idle' | 'locating' | 'submitting' | 'success' | 'error';

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Browser tidak mendukung geolokasi'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });
}

export function useCheckIn() {
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<CheckInResult | null>(null);

  const submit = useCallback(async (input: CheckInFormInput, type: AttendanceType = 'in') => {
    const label = type === 'out' ? 'Check-out' : 'Presensi';
    setStatus('locating');
    setMessage('Mengambil lokasi GPS...');

    try {
      const position = await getCurrentPosition();
      const { latitude, longitude, accuracy } = position.coords;

      setStatus('submitting');
      setMessage(`Mengirim ${label.toLowerCase()}...`);

      const res = await attendanceRequest(type, input, {
        latitude,
        longitude,
        accuracyM: accuracy ?? 0,
      });

      setResult(res);
      setStatus('success');
      setMessage(
        res.warning
          ? `${label} terkirim, tapi ditandai untuk peninjauan: ${res.message}`
          : `${label} berhasil!`,
      );
      return res;
    } catch (err: unknown) {
      setStatus('error');
      const isGeoError = err instanceof Error && /geoloc/i.test(err.message);
      const backendMessage =
        (err as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message;
      const text = isGeoError
        ? 'Gagal mengambil lokasi GPS. Izinkan akses lokasi di browser Anda.'
        : Array.isArray(backendMessage)
          ? backendMessage.join(', ')
          : backendMessage || `Gagal melakukan ${label.toLowerCase()}`;
      setMessage(text);
      throw err;
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setMessage('');
    setResult(null);
  }, []);

  return { status, message, result, submit, reset };
}