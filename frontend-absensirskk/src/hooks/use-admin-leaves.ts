'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllLeaves, updateLeaveStatus, editLeave } from '@/lib/api/admin/leaves';
import { isDutyRecord } from '@/lib/leave-labels';
import type { LeaveRequest, LeaveStatus } from '@/types/leave';
import { getErrorMessage } from '@/lib/errors';
import { notifyAdminNotificationsChanged } from './use-admin-notifications';

function sortLeaves(list: LeaveRequest[]): LeaveRequest[] {
  return [...list].sort((a, b) => {
    if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
    if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export interface LeaveFilters {
  status: LeaveStatus | '';
  type: string;
  search: string;
}

const EMPTY_FILTERS: LeaveFilters = { status: '', type: '', search: '' };

export function useAdminLeaves() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [filters, setFilters] = useState<LeaveFilters>(EMPTY_FILTERS);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getAllLeaves();
      setLeaves(sortLeaves(all.filter((x) => !isDutyRecord(x))));
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat data pengajuan izin/cuti.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = useCallback(
    async (id: string, status: LeaveStatus, rejectionReason?: string) => {
      setActingId(id);
      setMessage(null);
      try {
        await updateLeaveStatus(id, status, rejectionReason);
        setMessage({
          type: 'success',
          text: status === 'APPROVED' ? 'Pengajuan disetujui.' : 'Pengajuan ditolak.',
        });
        await load();
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui data.') });
      } finally {
        setActingId(null);
      }
    },
    [load],
  );

  const edit = useCallback(
    async (id: string, status: LeaveStatus, rejectionReason?: string) => {
      setActingId(id);
      setMessage(null);
      try {
        await editLeave(id, status, rejectionReason);
        setMessage({
          type: 'success',
          text: 'Data izin berhasil diperbarui.',
        });
        await load();
        notifyAdminNotificationsChanged();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui izin.') });
      } finally {
        setActingId(null);
      }
    },
    [load],
  );

  const counts = useMemo(
    () => ({
      pending: leaves.filter((x) => x.status === 'PENDING').length,
      approved: leaves.filter((x) => x.status === 'APPROVED').length,
      rejected: leaves.filter((x) => x.status === 'REJECTED').length,
      total: leaves.length,
    }),
    [leaves],
  );

  const filteredLeaves = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return leaves.filter((x) => {
      if (filters.status && x.status !== filters.status) return false;
      if (filters.type && x.type.toLowerCase() !== filters.type.toLowerCase()) return false;
      if (search) {
        const matchesName = x.employeeName.toLowerCase().includes(search);
        const matchesNip = x.nip.toLowerCase().includes(search);
        if (!matchesName && !matchesNip) return false;
      }
      return true;
    });
  }, [leaves, filters]);

  const resetFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

  return {
    leaves: filteredLeaves,
    counts,
    filters,
    setFilters,
    resetFilters,
    loading,
    actingId,
    message,
    decide,
    edit,
    reload: load,
  };
}
