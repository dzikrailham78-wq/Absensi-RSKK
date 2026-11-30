'use client';
import { formatLocalDate } from '@/lib/date';

import { useCallback, useEffect, useState } from 'react';
import {
  getAdminRosters,
  bulkAssignRoster,
  generateRoster,
  deleteRosterEntry,
  type RosterShift,
  type BulkAssignPayload,
  type GenerateRosterPayload,
} from '@/lib/api/admin/roster';
import { getAdminEmployees, type Employee } from '@/lib/api/admin/employees';
import {
  getShiftCategories,
  getShiftTemplates,
  type ShiftCategory,
  type ShiftTemplate,
} from '@/lib/api/admin/workhours';

function getWeekRange(): { from: string; to: string } {
  const now = new Date();
  const day = now.getDay();
  // Monday as first day of week
  const diffToMon = now.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(now.setDate(diffToMon));
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);

  const format = (d: Date) => formatLocalDate(d);
  return { from: format(mon), to: format(sun) };
}

export function useAdminRoster() {
  const week = getWeekRange();
  const [from, setFrom] = useState(week.from);
  const [to, setTo] = useState(week.to);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');

  const [roster, setRoster] = useState<RosterShift[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);

  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load masters (employees, categories, templates)
  const loadMasters = useCallback(async () => {
    try {
      const [empList, catList, tmplList] = await Promise.all([
        getAdminEmployees(),
        getShiftCategories(),
        getShiftTemplates(),
      ]);
      setEmployees(empList);
      setCategories(catList);
      setTemplates(tmplList);
    } catch {
      // master load failure
    }
  }, []);

  const loadRoster = useCallback(async () => {
    if (!from || !to) return;
    setLoading(true);
    try {
      const data = await getAdminRosters({
        from,
        to,
        employeeId: selectedEmployeeId || undefined,
      });
      setRoster(data);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat jadwal roster.' });
    } finally {
      setLoading(false);
    }
  }, [from, to, selectedEmployeeId]);

  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const assign = useCallback(
    async (payload: BulkAssignPayload) => {
      setActing(true);
      setMessage(null);
      try {
        const result = await bulkAssignRoster(payload);
        if (result.failed && result.failed.length > 0) {
          setMessage({
            type: 'error',
            text: `Sebagian gagal: ${result.succeeded} berhasil, ${result.failed.length} gagal (${result.failed[0].reason}).`,
          });
        } else {
          setMessage({
            type: 'success',
            text: `Berhasil mengatur ${result.succeeded} jadwal shift.`,
          });
        }
        await loadRoster();
      } catch (err: unknown) {
        const text = err instanceof Error ? err.message : 'Gagal menyimpan penugasan shift.';
        setMessage({ type: 'error', text });
        throw err;
      } finally {
        setActing(false);
      }
    },
    [loadRoster],
  );

  const generate = useCallback(
    async (payload: GenerateRosterPayload) => {
      setActing(true);
      setMessage(null);
      try {
        const result = await generateRoster(payload);
        setMessage({
          type: 'success',
          text: `Roster berhasil dibuat: ${result.createdCount} jadwal dibuat, ${result.skippedExistingCount} jadwal sudah ada dilewati.`,
        });
        await loadRoster();
      } catch (err: unknown) {
        const text = err instanceof Error ? err.message : 'Gagal generate roster.';
        setMessage({ type: 'error', text });
        throw err;
      } finally {
        setActing(false);
      }
    },
    [loadRoster],
  );

  const removeEntry = useCallback(
    async (employeeId: string, date: string) => {
      setActing(true);
      setMessage(null);
      try {
        await deleteRosterEntry(employeeId, date);
        setMessage({ type: 'success', text: 'Jadwal shift berhasil dihapus.' });
        await loadRoster();
      } catch (err: unknown) {
        const text = err instanceof Error ? err.message : 'Gagal menghapus jadwal shift.';
        setMessage({ type: 'error', text });
        throw err;
      } finally {
        setActing(false);
      }
    },
    [loadRoster],
  );

  return {
    from,
    setFrom,
    to,
    setTo,
    selectedEmployeeId,
    setSelectedEmployeeId,
    roster,
    employees,
    categories,
    templates,
    loading,
    acting,
    message,
    setMessage,
    loadRoster,
    assign,
    generate,
    removeEntry,
  };
}