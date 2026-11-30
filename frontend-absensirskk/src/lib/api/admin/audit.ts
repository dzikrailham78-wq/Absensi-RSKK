import api from '@/lib/api';

export interface AuditLogItem {
  id: string;
  at: string;
  actorName: string;
  actorNip?: string;
  action: string;
  entity: string;
  entityId?: string | number;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

export interface AuditLogResponse {
  items: AuditLogItem[];
  total: number;
}

export interface QueryAuditLogParams {
  entity?: string;
  action?: string;
  actorId?: string;
  limit?: string | number;
}

export async function getAuditLogs(params?: QueryAuditLogParams): Promise<AuditLogResponse> {
  const res = await api.get<AuditLogResponse>('/admin/audit-logs', { params });
  return res.data;
}
