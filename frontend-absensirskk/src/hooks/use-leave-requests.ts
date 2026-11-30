'use client';

import { useCallback, useEffect, useState } from 'react';
import { createLeave, getMyLeaves, type CreateLeavePayload } from '@/lib/api/leaves';
import { isDutyRecord } from '@/lib/leave-labels';
import type { LeaveRequest, LeaveStatus } from '@/types/leave';

function sortLeaves(list: LeaveRequest[]): LeaveRequest[] {
  return [...list].sort((a, b) => {
    if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
    if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function useLeaveRequests() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getMyLeaves();
      setLeaves(sortLeaves(all.filter((x) => !isDutyRecord(x))));
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat riwayat pengajuan.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = useCallback(async (payload: CreateLeavePayload) => {
    setSubmitting(true);
    setMessage(null);
    try {
      await createLeave(payload);
      setMessage({ type: 'success', text: 'Pengajuan izin berhasil dikirim dan menunggu persetujuan Admin.' });
      await load();
    } catch (err) {
      const backendMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
        ?.message;
      const text = Array.isArray(backendMessage) ? backendMessage.join(', ') : backendMessage;
      setMessage({ type: 'error', text: text || 'Pengajuan izin belum terkirim. Terjadi kesalahan pada server.' });
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, [load]);

  return { leaves, loading, submitting, message, submit, reload: load };
}

export type { LeaveStatus };