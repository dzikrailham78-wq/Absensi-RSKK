export type DailyReportStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface DailyReport {
  id: string;
  employeeId: string;
  date: string;
  title: string;
  content: string;
  photos: string[] | null;
  startTime: string;
  endTime: string;
  status: DailyReportStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}