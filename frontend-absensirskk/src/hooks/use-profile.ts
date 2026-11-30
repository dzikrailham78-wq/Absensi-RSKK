'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
  changePassword,
  type ProfileData,
  type UpdateProfilePayload,
  type ChangePasswordPayload,
} from '@/lib/api/profile';
import { getSessions, revokeSession, type Session } from '@/lib/api/auth';
import { getErrorMessage } from '@/lib/errors';

export function useProfile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProfile();
      setProfile(data);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat profil.' });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const data = await getSessions();
      setSessions(data);
    } catch {
      // ignore
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadSessions();
  }, [load, loadSessions]);

  const save = useCallback(async (payload: UpdateProfilePayload) => {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateProfile(payload);
      setProfile(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      setMessage({ type: 'success', text: 'Profil berhasil diperbarui.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal menyimpan profil.') });
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const uploadPhoto = useCallback(async (file: File) => {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await uploadProfilePhoto(file);
      setProfile(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      setMessage({ type: 'success', text: 'Foto profil berhasil diunggah.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal mengunggah foto.') });
    } finally {
      setSaving(false);
    }
  }, []);

  const removePhoto = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await removeProfilePhoto();
      setProfile(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      setMessage({ type: 'success', text: 'Foto profil dihapus.' });
    } catch {
      setMessage({ type: 'error', text: 'Gagal menghapus foto.' });
    } finally {
      setSaving(false);
    }
  }, []);

  const changePwd = useCallback(async (payload: ChangePasswordPayload) => {
    setSaving(true);
    setMessage(null);
    try {
      await changePassword(payload);
      setMessage({ type: 'success', text: 'Password berhasil diubah.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal mengubah password.') });
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const revokeSessionById = useCallback(async (sessionId: string) => {
    setMessage(null);
    try {
      await revokeSession(sessionId);
      setMessage({ type: 'success', text: 'Sesi perangkat berhasil dicabut.' });
      await loadSessions();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Gagal mencabut sesi perangkat.') });
    }
  }, [loadSessions]);

  return {
    profile,
    loading,
    saving,
    message,
    sessions,
    sessionsLoading,
    loadSessions,
    revokeSessionById,
    save,
    uploadPhoto,
    removePhoto,
    changePwd,
    reload: load,
  };
}
