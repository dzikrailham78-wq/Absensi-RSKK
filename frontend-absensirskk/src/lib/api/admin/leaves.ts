import api from '@/lib/api';
import type { LeaveRequest, LeaveStatus } from '@/types/leave';

export async function getAllLeaves(nip?: string): Promise<LeaveRequest[]> {
  const res = await api.get<LeaveRequest[]>('/leaves', { params: nip ? { nip } : undefined });
  return res.data;
}

export async function updateLeaveStatus(
  id: string,
  status: LeaveStatus,
  rejectionReason?: string,
): Promise<LeaveRequest> {
  const res = await api.patch<LeaveRequest>(`/leaves/${id}/status`, { status, rejectionReason });
  return res.data;
}

export async function editLeave(
  id: string,
  status: LeaveStatus,
  rejectionReason?: string,
): Promise<LeaveRequest> {
  const res = await api.patch<LeaveRequest>(`/leaves/${id}`, { status, rejectionReason });
  return res.data;
}
