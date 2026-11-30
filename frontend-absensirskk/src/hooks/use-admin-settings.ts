'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getAttendanceSettings,
  updateAttendanceSettings,
  type UpdateAttendanceSettingsPayload,
} from '@/lib/api/admin/settings';
import type { AttendanceSettings } from '@/types/attendance-settings';
import { getErrorMessage } from '@/lib/errors';

export function useAdminSettings() {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAttendanceSettings();
      setSettings(data);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat pengaturan.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async (payload: UpdateAttendanceSettingsPayload) => {
    setSaving(true);
    setMessage(null);
    try {
      await updateAttendanceSettings(payload);
      setMessage({ type: 'success', text: 'Pengaturan kehadiran berhasil diperbarui.' });
      await load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal menambahkan jabatan.') });
      throw err;
    } finally {
      setSaving(false);
    }
  }, [load]);

  return { settings, loading, saving, message, save };
}