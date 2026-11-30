import api from '@/lib/api';

export interface RosterEmployee {
  id: string;
  nip: string;
  name: string;
  department?: string;
  categoryId?: string;
}

export interface RosterTemplate {
  id: string;
  categoryId: string;
  name: string;
  startTime: string;
  endTime: string;
  crossesMidnight?: boolean;
  toleranceInMin?: number;
}

export interface RosterShift {
  id: string;
  employeeId: string;
  templateId: string;
  date: string;
  template: RosterTemplate;
  employee?: RosterEmployee;
}

export interface QueryRosterParams {
  employeeId?: string;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface BulkAssignItem {
  employeeId: string;
  templateId: string;
  date: string; // YYYY-MM-DD
}

export interface BulkAssignPayload {
  assignments: BulkAssignItem[];
}

export interface BulkAssignResponse {
  succeeded: number;
  failed: Array<{ index: number; reason: string }>;
}

export interface GenerateRosterPayload {
  categoryId: string;
  year: number;
  month: number;
}

export interface GenerateRosterResponse {
  createdCount: number;
  skippedExistingCount: number;
  employeeCount: number;
  businessDayCount: number;
}

export async function getAdminRosters(params: QueryRosterParams): Promise<RosterShift[]> {
  const res = await api.get<RosterShift[] | { data: RosterShift[] }>('/admin/rosters', {
    params,
  });
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function bulkAssignRoster(payload: BulkAssignPayload): Promise<BulkAssignResponse> {
  const res = await api.post<BulkAssignResponse>('/admin/rosters/bulk', payload);
  return res.data;
}

export async function generateRoster(payload: GenerateRosterPayload): Promise<GenerateRosterResponse> {
  const res = await api.post<GenerateRosterResponse>('/admin/rosters/generate', payload);
  return res.data;
}

export async function deleteRosterEntry(employeeId: string, date: string): Promise<void> {
  await api.delete(`/admin/rosters/${encodeURIComponent(employeeId)}/${encodeURIComponent(date)}`);
}
