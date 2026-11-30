import api from '@/lib/api';
import type { JobRole } from '@/types/role';

export interface RoleInput {
  code?: string;
  name: string;
  description?: string;
  shiftCategoryId?: string;
}

export async function getRoles(): Promise<JobRole[]> {
  const res = await api.get<JobRole[]>('/admin/roles');
  return res.data;
}

export async function createRole(payload: RoleInput): Promise<JobRole> {
  const res = await api.post<JobRole>('/admin/roles', payload);
  return res.data;
}

export async function updateRole(code: string, payload: Omit<RoleInput, 'code'>): Promise<JobRole> {
  const res = await api.patch<JobRole>(`/admin/roles/${code}`, payload);
  return res.data;
}

export async function deleteRole(code: string): Promise<void> {
  await api.delete(`/admin/roles/${code}`);
}