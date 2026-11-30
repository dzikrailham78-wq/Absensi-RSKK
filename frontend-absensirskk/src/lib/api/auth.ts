import api from '@/lib/api';
import type { LoginPayload, LoginResult } from '@/types/auth';

export async function loginRequest(payload: LoginPayload): Promise<LoginResult> {
  const res = await api.post<LoginResult>('/auth/login', payload);
  return res.data;
}

export async function logoutRequest(refreshToken: string): Promise<void> {
  await api.post('/auth/logout', { refreshToken });
}

export interface Session {
  id: string;
  deviceInfo: string | null;
  ip: string | null;
  createdAt: string;
  expiresAt: string;
}

export async function getSessions(): Promise<Session[]> {
  const res = await api.get<Session[]>('/auth/sessions');
  return res.data;
}

export async function revokeSession(id: string): Promise<void> {
  await api.delete(`/auth/sessions/${encodeURIComponent(id)}`);
}