'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllLeaves, updateLeaveStatus } from '@/lib/api/admin/leaves';
import { isDutyRecord } from '@/lib/leave-labels';
import type { LeaveRequest, LeaveStatus } from '@/types/leave';
import { getErrorMessage } from '@/lib/errors';
import { notifyAdminNotificationsChanged } from './use-admin-notifications';

export interface AdminDutyFilters {
  status: string;
  type: string;
  employee: string;
}

const EMPTY_FILTERS: AdminDutyFilters = { status: '', type: '', employee: '' };

function sortDuties(list: LeaveRequest[]): LeaveRequest[] {
  return [...list].sort((a, b) => {
    if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
    if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function useAdminDuty() {
  const [duties, setDuties] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [filters, setFilters] = useState<AdminDutyFilters>(EMPTY_FILTERS);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getAllLeaves();
      setDuties(sortDuties(all.filter(isDutyRecord)));
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat data pengajuan dinas luar.' });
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
          text: status === 'APPROVED' ? 'Pengajuan dinas disetujui.' : 'Pengajuan dinas ditolak.',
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

  const resetFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const stats = useMemo(
    () => ({
      pending: duties.filter((x) => x.status === 'PENDING').length,
      approved: duties.filter((x) => x.status === 'APPROVED').length,
      rejected: duties.filter((x) => x.status === 'REJECTED').length,
      total: duties.length,
    }),
    [duties],
  );

  const filteredDuties = useMemo(() => {
    const search = filters.employee.toLowerCase().trim();
    return duties.filter((x) => {
      if (filters.status && x.status !== filters.status) return false;
      if (filters.type && x.type !== filters.type) return false;
      if (search) {
        const name = x.employeeName.toLowerCase();
        const nip = x.nip.toLowerCase();
        const reason = x.reason.toLowerCase();
        if (!name.includes(search) && !nip.includes(search) && !reason.includes(search)) return false;
      }
      return true;
    });
  }, [duties, filters]);

  return {
    duties: filteredDuties,
    stats,
    loading,
    actingId,
    message,
    filters,
    setFilters,
    resetFilters,
    decide,
    reload: load,
  };
}