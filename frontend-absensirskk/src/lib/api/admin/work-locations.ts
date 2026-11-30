import api from '@/lib/api';

export interface WorkLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface CreateLocationPayload {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface UpdateLocationPayload {
  name?: string;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
}

export async function getWorkLocations(): Promise<WorkLocation[]> {
  const res = await api.get<WorkLocation[] | { data: WorkLocation[] }>('/admin/work-locations');
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function createWorkLocation(payload: CreateLocationPayload): Promise<WorkLocation> {
  const res = await api.post<WorkLocation>('/admin/work-locations', payload);
  return res.data;
}

export async function updateWorkLocation(
  id: number | string,
  payload: UpdateLocationPayload,
): Promise<WorkLocation> {
  const res = await api.patch<WorkLocation>(
    `/admin/work-locations/${encodeURIComponent(String(id))}`,
    payload,
  );
  return res.data;
}

