'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  addEmployee,
  deleteEmployee,
  editEmployee,
  resetEmployeePassword,
  getAdminEmployees,
  getJobRoles,
  type AddEmployeePayload,
  type EditEmployeePayload,
  type Employee,
  type JobRole,
} from '@/lib/api/admin/employees';
import { getShiftCategories, type ShiftCategory } from '@/lib/api/admin/workhours';
import { getWorkLocations, type WorkLocation } from '@/lib/api/admin/work-locations';
import { getErrorMessage } from '@/lib/errors';

export function useAdminEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [workLocations, setWorkLocations] = useState<WorkLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [emps, roles, cats, locs] = await Promise.all([
        getAdminEmployees(),
        getJobRoles(),
        getShiftCategories().catch(() => []),
        getWorkLocations().catch(() => []),
      ]);
      setEmployees(emps);
      setJobRoles(roles);
      setCategories(cats);
      setWorkLocations(locs);
    } catch {
      setError('Gagal memuat data pegawai.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = useCallback(async (payload: AddEmployeePayload): Promise<string | null> => {
    try {
      await addEmployee(payload);
      await load();
      return null;
    } catch (err: unknown) {
      return getErrorMessage(err, 'Gagal mendaftarkan pegawai.');
    }
  }, [load]);

  const edit = useCallback(async (id: string, payload: EditEmployeePayload): Promise<string | null> => {
    try {
      await editEmployee(id, payload);
      await load();
      return null;
    } catch (err: unknown) {
      return getErrorMessage(err, 'Gagal menyimpan perubahan.');
    }
  }, [load]);

  const remove = useCallback(async (id: string): Promise<string | null> => {
    try {
      await deleteEmployee(id);
      await load();
      return null;
    } catch (err: unknown) {
      return getErrorMessage(err, 'Gagal menghapus pegawai.');
    }
  }, [load]);

  const resetPwd = useCallback(async (id: string, newPassword: string): Promise<string | null> => {
    try {
      await resetEmployeePassword(id, { password: newPassword });
      return null;
    } catch (err: unknown) {
      return getErrorMessage(err, 'Gagal mereset password.');
    }
  }, []);

  return { employees, jobRoles, categories, workLocations, loading, error, reload: load, add, edit, remove, resetPwd };
}