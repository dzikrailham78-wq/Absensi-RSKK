export interface Employee {
  id: string;
  nip: string;
  name: string;
  role: string;
  position?: string | null;
  department?: string | null;
  email?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
}

export interface LoginPayload {
  nip: string;
  password: string;
  deviceInfo?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult extends AuthTokens {
  employee: Employee;
}