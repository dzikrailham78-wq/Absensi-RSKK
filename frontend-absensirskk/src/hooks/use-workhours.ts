
'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  addShiftCategory,
  deleteShiftTemplate,
  getShiftCategories,
  getShiftTemplates,
  saveShiftTemplate,
  toggleShiftActive,
  updateShiftCategory,
  type AddCategoryPayload,
  type SaveShiftPayload,
  type ShiftCategory,
  type ShiftTemplate,
  type UpdateCategoryPayload,
} from '@/lib/api/admin/workhours';

const DAY_LABELS: Record<string, string> = {
  '1': 'Sen', '2': 'Sel', '3': 'Rab', '4': 'Kam',
  '5': 'Jum', '6': 'Sab', '7': 'Min',
};

export function formatWorkDays(workDays: string): string {
  const days = workDays.split(',').map((d) => d.trim()).filter(Boolean);
  return days.map((d) => DAY_LABELS[d] || d).join(', ');
}

export function calcShiftDuration(start: string, end: string): string {
  const [sh, sm] = start.slice(0, 5).split(':').map(Number);
  const [eh, em] = end.slice(0, 5).split(':').map(Number);
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} jam ${m} mnt` : `${h} jam`;
}

export function useWorkhours() {
  const [categories, setCategories] = useState<ShiftCategory[]>([]);
  const [shifts, setShifts] = useState<ShiftTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cats, tmpl] = await Promise.all([getShiftCategories(), getShiftTemplates()]);
      setCategories(cats);
      setShifts(tmpl);
    } catch {
      setError('Gagal memuat data jam kerja.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addCategory = useCallback(async (payload: AddCategoryPayload): Promise<string | null> => {
    try {
      await addShiftCategory(payload);
      await load();
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Gagal membuat kategori.';
    }
  }, [load]);

  const saveShift = useCallback(async (payload: SaveShiftPayload, id?: string): Promise<string | null> => {
    try {
      await saveShiftTemplate(payload, id);
      await load();
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Gagal menyimpan shift.';
    }
  }, [load]);

  const deleteShift = useCallback(async (id: string): Promise<string | null> => {
    try {
      await deleteShiftTemplate(id);
      await load();
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Gagal menghapus shift.';
    }
  }, [load]);

  const toggleActive = useCallback(async (id: string, active: boolean): Promise<string | null> => {
    try {
      await toggleShiftActive(id, active);
      await load();
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Gagal mengubah status.';
    }
  }, [load]);

  const editCategory = useCallback(async (id: string, payload: UpdateCategoryPayload): Promise<string | null> => {
    try {
      await updateShiftCategory(id, payload);
      await load();
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Gagal mengubah kategori.';
    }
  }, [load]);

  const stats = {
    total: shifts.length,
    active: shifts.filter((s) => s.active !== false).length,
    inactive: shifts.filter((s) => s.active === false).length,
    avgTolerance: shifts.length
      ? Math.round(shifts.reduce((a, s) => a + (s.toleranceInMin || 0), 0) / shifts.length)
      : 15,
  };

  return { categories, shifts, loading, error, stats, reload: load, addCategory, editCategory, saveShift, deleteShift, toggleActive };
}