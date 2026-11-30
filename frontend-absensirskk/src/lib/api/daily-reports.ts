import api from '@/lib/api';
import type { DailyReport } from '@/types/daily-report';

export interface DailyReportInput {
  date: string;
  title: string;
  startTime: string;
  endTime: string;
  content: string;
  photos?: File[];
}

function toFormData(input: DailyReportInput): FormData {
  const fd = new FormData();
  fd.append('date', input.date);
  fd.append('title', input.title);
  fd.append('startTime', input.startTime);
  fd.append('endTime', input.endTime);
  fd.append('content', input.content);
  (input.photos ?? []).forEach((file) => fd.append('photos', file));
  return fd;
}

export async function getMyDailyReports(month: string): Promise<DailyReport[]> {
  const res = await api.get<DailyReport[]>('/me/daily-reports', { params: { month } });
  return res.data;
}

export async function createDailyReport(input: DailyReportInput): Promise<DailyReport> {
  const res = await api.post<DailyReport>('/me/daily-reports', toFormData(input), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function updateDailyReport(id: string, input: Partial<DailyReportInput>): Promise<DailyReport> {
  const fd = new FormData();
  if (input.date) fd.append('date', input.date);
  if (input.title) fd.append('title', input.title);
  if (input.startTime) fd.append('startTime', input.startTime);
  if (input.endTime) fd.append('endTime', input.endTime);
  if (input.content) fd.append('content', input.content);
  (input.photos ?? []).forEach((file) => fd.append('photos', file));
  const res = await api.patch<DailyReport>(`/me/daily-reports/${id}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deleteDailyReport(id: string): Promise<void> {
  await api.delete(`/me/daily-reports/${id}`);
}