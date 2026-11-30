import api from '@/lib/api';
import type { LeaveRequest } from '@/types/leave';

export async function getMyLeaves(): Promise<LeaveRequest[]> {
  const res = await api.get<LeaveRequest[]>('/leaves/my');
  return res.data;
}

export interface CreateLeavePayload {
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  attachment?: File;
  attachmentUrl?: string;
}

export async function createLeave(payload: CreateLeavePayload): Promise<LeaveRequest> {
  if (payload.attachment) {
    const formData = new FormData();
    formData.append('type', payload.type);
    formData.append('startDate', payload.startDate);
    formData.append('endDate', payload.endDate);
    formData.append('reason', payload.reason);
    formData.append('attachment', payload.attachment);
    const res = await api.post<{ data: LeaveRequest }>('/leaves', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  }
  const res = await api.post<{ data: LeaveRequest }>('/leaves', payload);
  return res.data.data;
}
