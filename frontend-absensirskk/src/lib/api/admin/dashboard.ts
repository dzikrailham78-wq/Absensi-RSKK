import api from '@/lib/api';
import type { DashboardStats } from '@/types/admin-dashboard';

export interface DashboardFilter {
  date?: string;
  month?: string;
  year?: string;
}

export async function getDashboardStats(filter: DashboardFilter): Promise<DashboardStats> {
  const res = await api.get<DashboardStats>('/admin/dashboard/stats', { params: filter });
  return res.data;
}