import api from '@/lib/api';

export interface ProfileData {
  id: string;
  nip: string;
  name: string;
  position: string | null;
  email: string | null;
  phone: string | null;
  department: string | null;
  photoUrl: string | null;
  role: 'employee' | 'admin' | 'unit_head';
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  phone?: string;
  department?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export async function getProfile(): Promise<ProfileData> {
  const res = await api.get<ProfileData>('/me');
  return res.data;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<ProfileData> {
  const res = await api.patch<ProfileData>('/me', payload);
  return res.data;
}

export async function uploadProfilePhoto(file: File): Promise<ProfileData> {
  const formData = new FormData();
  formData.append('photo', file);
  const res = await api.post<ProfileData>('/me/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function removeProfilePhoto(): Promise<ProfileData> {
  const res = await api.delete<ProfileData>('/me/photo');
  return res.data;
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  await api.patch('/me/password', payload);
}