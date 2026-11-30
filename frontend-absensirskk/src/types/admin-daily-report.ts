export interface EmployeeSummary {
  id: string;
  nip: string;
  name: string;
  categoryId: string | null;
}

export interface AdminDailyReport {
  id: string;
  date: string;
  title: string;
  startTime: string;
  endTime: string;
  content: string;
  verified: boolean;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionReason: string | null;
  photos: string[] | null;
  createdAt: string;
  updatedAt: string;
  employee: EmployeeSummary;
}

export interface AdminDailyReportsResult {
  reports: AdminDailyReport[];
  notSubmitted: EmployeeSummary[];
}