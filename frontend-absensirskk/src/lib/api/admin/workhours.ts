
import api from '@/lib/api';

export interface ShiftCategory {
  id: string;
  name: string;
  schedulingMode: 'fixed' | 'rostered';
}

export interface ShiftTemplate {
  id: string;
  categoryId: string;
  name: string;
  startTime: string; 
  endTime: string;
  toleranceInMin: number;
  crossesMidnight: boolean;
  workDays: string;
  active: boolean;
  unit?: string;
  code?: string;
}

export interface SaveShiftPayload {
  categoryId: string;
  name: string;
  startTime: string;
  endTime: string;
  toleranceInMin: number;
  crossesMidnight: boolean;
  workDays: string;
  active: boolean;
}

export interface AddCategoryPayload {
  name: string;
  schedulingMode: 'fixed' | 'rostered';
}

export async function getShiftCategories(): Promise<ShiftCategory[]> {
  const res = await api.get<ShiftCategory[] | { data: ShiftCategory[] }>('/admin/categories');
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function addShiftCategory(payload: AddCategoryPayload): Promise<ShiftCategory> {
  const res = await api.post<ShiftCategory>('/admin/categories', payload);
  return res.data;
}

export async function getShiftTemplates(): Promise<ShiftTemplate[]> {
  const res = await api.get<ShiftTemplate[] | { data: ShiftTemplate[] }>('/admin/shift-templates');
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function saveShiftTemplate(payload: SaveShiftPayload, id?: string): Promise<ShiftTemplate> {
  const res = id
    ? await api.patch<ShiftTemplate>(`/admin/shift-templates/${encodeURIComponent(id)}`, payload)
    : await api.post<ShiftTemplate>('/admin/shift-templates', payload);
  return res.data;
}

export async function deleteShiftTemplate(id: string): Promise<void> {
  await api.delete(`/admin/shift-templates/${encodeURIComponent(id)}`);
}

export async function toggleShiftActive(id: string, active: boolean): Promise<ShiftTemplate> {
  const res = await api.patch<ShiftTemplate>(`/admin/shift-templates/${encodeURIComponent(id)}`, { active });
  return res.data;
}

export interface UpdateCategoryPayload {
  name?: string;
  schedulingMode?: 'fixed' | 'rostered';
}

export async function updateShiftCategory(id: string, payload: UpdateCategoryPayload): Promise<ShiftCategory> {
  const res = await api.patch<ShiftCategory>(`/admin/categories/${encodeURIComponent(id)}`, payload);
  return res.data;
}