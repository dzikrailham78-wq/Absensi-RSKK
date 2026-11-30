import api from '@/lib/api';

export interface Employee {
  id: string;
  nip: string;
  name: string;
  role: 'employee' | 'admin';
  jobRoleId?: string;
  position?: string;
  department?: string;
  email?: string;
  phone?: string;
  photoUrl?: string;
  categoryId?: string | null;
  workLocationId?: string | null;
  active?: boolean;
}

export interface JobRole {
  id: string;
  name: string;
  code: string;
}

export interface AddEmployeePayload {
  nip: string;
  name?: string;
  password: string;
  role: 'employee' | 'admin';
  jobRoleId?: string;
  categoryId?: string;
  workLocationId?: string;
}

export interface EditEmployeePayload {
  name?: string;
  role?: 'employee' | 'admin';
  jobRoleId?: string | null;
  position?: string;
  department?: string;
  categoryId?: string | null;
  workLocationId?: string | null;
  active?: boolean;
}

export async function getAdminEmployees(): Promise<Employee[]> {
  const res = await api.get<Employee[] | { data: Employee[] }>('/admin/employees');
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function getJobRoles(): Promise<JobRole[]> {
  const res = await api.get<JobRole[] | { data: JobRole[] }>('/roles');
  const raw = res.data;
  return Array.isArray(raw) ? raw : (raw.data ?? []);
}

export async function addEmployee(payload: AddEmployeePayload): Promise<Employee> {
  const res = await api.post<Employee>('/admin/employees', payload);
  return res.data;
}

export async function editEmployee(id: string, payload: EditEmployeePayload): Promise<Employee> {
  const res = await api.patch<Employee>(`/admin/employees/${encodeURIComponent(id)}`, payload);
  return res.data;
}

export async function deleteEmployee(id: string): Promise<void> {
  await api.delete(`/admin/employees/${encodeURIComponent(id)}`);
}

export interface ResetPasswordPayload { password: string; }
export async function resetEmployeePassword(id: string, payload: ResetPasswordPayload): Promise<void> {
  await api.post(`/admin/employees/${encodeURIComponent(id)}/reset-password`, payload);
}