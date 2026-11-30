import api from '@/lib/api';

export interface MyShiftTemplate {
  id: string;
  categoryId: string;
  name: string;
  startTime: string;
  endTime: string;
  toleranceInMin: number;
  crossesMidnight: boolean;
  workDays: string;
  active: boolean;
  code?: string;
}

export interface MyShiftCategory {
  id: string;
  name: string;
  schedulingMode: 'fixed' | 'rostered';
}

export interface MyAvailableTemplatesResponse {
  category: MyShiftCategory;
  workLocation: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  } | null;
  templates: MyShiftTemplate[];
}

export interface MyAssignedShift {
  id: string;
  employeeId: string;
  templateId: string;
  date: string;
  template: MyShiftTemplate;
}

export async function getMyAvailableTemplates(): Promise<MyAvailableTemplatesResponse> {
  const res = await api.get<MyAvailableTemplatesResponse>('/me/shift-templates');
  return res.data;
}

export async function getMyShifts(from: string, to: string): Promise<MyAssignedShift[]> {
  const res = await api.get<MyAssignedShift[] | { data: MyAssignedShift[] }>('/me/shifts', {
    params: { from, to },
  });
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function selectMyShift(templateId: string): Promise<MyAssignedShift> {
  const res = await api.post<MyAssignedShift>('/me/shifts/select', { templateId });
  return res.data;
}

