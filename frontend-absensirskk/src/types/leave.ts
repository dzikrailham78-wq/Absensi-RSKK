
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type LeaveCategory = 'cuti' | 'sakit' | 'izin' | 'dinas';

export interface LeaveRequest {
  id: string;
  nip: string;
  employeeName: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentUrl: string | null;
  status: LeaveStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}