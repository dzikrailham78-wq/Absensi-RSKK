'use client';

import { useCallback, useEffect, useState } from 'react';
import { createLeave, getMyLeaves } from '@/lib/api/leaves';
import { dutyTypeLabel, isDutyRecord } from '@/lib/leave-labels';
import type { LeaveRequest } from '@/types/leave';

export type DutyType = 'masuk_dinas' | 'dinas_masuk' | 'dinas_full' | 'dinas_libur';

export interface DutyFormInput {
  dutyType: DutyType;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  agenda: string;
  /** Lampiran surat tugas / SPT (opsional). JPEG/PNG, maks 5 MB (batas backend). */
  attachment?: File;
}

function sortDuties(list: LeaveRequest[]): LeaveRequest[] {
  return [...list].sort((a, b) => {
    if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
    if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function useDutyRequests() {
  const [duties, setDuties] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getMyLeaves();
      setDuties(sortDuties(all.filter(isDutyRecord)));
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat riwayat pengajuan dinas.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = useCallback(
    async (input: DutyFormInput) => {
      setSubmitting(true);
      setMessage(null);
      try {
        const label = dutyTypeLabel(input.dutyType);
        const gpsTag =
          input.latitude != null && input.longitude != null
            ? ` [GPS: ${input.latitude.toFixed(6)},${input.longitude.toFixed(6)}]`
            : '';
        const reason = `[${label}] Lokasi: ${input.location} | ${input.agenda} (${input.startTime} - ${input.endTime} WIB)${gpsTag}`;

        await createLeave({
          type: input.dutyType,
          startDate: input.startDate,
          endDate: input.endDate,
          reason,
          attachment: input.attachment,
        });
        setMessage({ type: 'success', text: 'Pengajuan dinas luar berhasil dikirim dan menunggu persetujuan Admin.' });
        await load();
      } catch (err) {
        const backendMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
          ?.message;
        const text = Array.isArray(backendMessage) ? backendMessage.join(', ') : backendMessage;
        setMessage({ type: 'error', text: text || 'Pengajuan dinas belum terkirim. Terjadi kesalahan pada server.' });
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [load],
  );

  return { duties, loading, submitting, message, submit, reload: load };
}