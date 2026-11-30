'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getWorkLocations,
  createWorkLocation,
  updateWorkLocation,
  type WorkLocation,
  type CreateLocationPayload,
  type UpdateLocationPayload,
} from '@/lib/api/admin/work-locations';

export function useAdminWorkLocations() {
  const [locations, setLocations] = useState<WorkLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getWorkLocations();
      setLocations(data);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat daftar lokasi kerja.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addLocation = useCallback(
    async (payload: CreateLocationPayload): Promise<string | null> => {
      setSaving(true);
      setMessage(null);
      try {
        await createWorkLocation(payload);
        setMessage({ type: 'success', text: `Lokasi "${payload.name}" berhasil ditambahkan.` });
        await load();
        return null;
      } catch (err: unknown) {
        const text = err instanceof Error ? err.message : 'Gagal menambahkan lokasi.';
        setMessage({ type: 'error', text });
        return text;
      } finally {
        setSaving(false);
      }
    },
    [load],
  );

  const editLocation = useCallback(
    async (id: number | string, payload: UpdateLocationPayload): Promise<string | null> => {
      setSaving(true);
      setMessage(null);
      try {
        await updateWorkLocation(id, payload);
        setMessage({ type: 'success', text: 'Lokasi berhasil diperbarui.' });
        await load();
        return null;
      } catch (err: unknown) {
        const text = err instanceof Error ? err.message : 'Gagal memperbarui lokasi.';
        setMessage({ type: 'error', text });
        return text;
      } finally {
        setSaving(false);
      }
    },
    [load],
  );

  return {
    locations,
    loading,
    saving,
    message,
    setMessage,
    reload: load,
    addLocation,
    editLocation,
  };
}

