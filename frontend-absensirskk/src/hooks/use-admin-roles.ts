'use client';

import { useCallback, useEffect, useState } from 'react';
import { getRoles, createRole, updateRole, deleteRole, type RoleInput } from '@/lib/api/admin/roles';
import { getShiftCategories, type ShiftCategory } from '@/lib/api/admin/workhours';
import type { JobRole } from '@/types/role';
import { getErrorMessage } from '@/lib/errors';

export function useAdminRoles() {
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, c] = await Promise.all([getRoles(), getShiftCategories()]);
      setRoles(r);
      setCategories(c);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat data jabatan.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(
    async (input: RoleInput) => {
      setSaving(true);
      setMessage(null);
      try {
        await createRole(input);
        setMessage({ type: 'success', text: 'Jabatan baru berhasil ditambahkan.' });
        await load();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal memperbarui jabatan.') });
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [load],
  );

  const update = useCallback(
    async (code: string, input: Omit<RoleInput, 'code'>) => {
      setSaving(true);
      setMessage(null);
      try {
        await updateRole(code, input);
        setMessage({ type: 'success', text: 'Jabatan berhasil diperbarui.' });
        await load();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal menambahkan jabatan.') });
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [load],
  );

  const remove = useCallback(
    async (code: string) => {
      setSaving(true);
      setMessage(null);
      try {
        await deleteRole(code);
        setMessage({ type: 'success', text: 'Jabatan dihapus.' });
        await load();
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err, '...') });
      } finally {
        setSaving(false);
      }
    },
    [load],
  );

  return { roles, categories, loading, saving, message, create, update, remove };
}