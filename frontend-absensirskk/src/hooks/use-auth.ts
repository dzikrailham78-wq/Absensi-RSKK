'use client';

import { useCallback, useEffect, useState } from 'react';
import { loginRequest, logoutRequest } from '@/lib/api/auth';
import type { Employee } from '@/types/auth';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'user';

function readStoredUser(): Employee | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Employee) : null;
  } catch {
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(readStoredUser());
    setLoading(false);
  }, []);

  const login = useCallback(async (nip: string, password: string) => {
    const deviceInfo =
      typeof navigator !== 'undefined'
        ? navigator.userAgent.substring(0, 100)
        : 'web-browser';

    const result = await loginRequest({ nip, password, deviceInfo });

    localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(result.employee));
    setUser(result.employee);

    return result.employee;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (refreshToken) {
      try {
        await logoutRequest(refreshToken);
      } catch {
      }
    }

    localStorage.clear();
    setUser(null);
  }, []);

  const isAuthenticated = useCallback(() => {
    return typeof window !== 'undefined' && !!localStorage.getItem(ACCESS_TOKEN_KEY);
  }, []);

  return { user, loading, login, logout, isAuthenticated };
}