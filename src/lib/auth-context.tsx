'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api, saveToken, clearToken, getStoredToken } from './api';

interface LoginResponse {
  accessToken: string;
  staff: { id: string; name: string; email: string; role: string };
}

interface AuthContextValue {
  businessId: string | null;
  staff: LoginResponse['staff'] | null;
  isReady: boolean;
  login: (businessId: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const BIZ_KEY = 'omnicommerce_business_id';
const STAFF_KEY = 'omnicommerce_staff';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [staff, setStaff] = useState<LoginResponse['staff'] | null>(null);
  const [isReady, setIsReady] = useState(false);
  const router = useRouter();

  // Rehydrate from localStorage on first load - a hard refresh shouldn't log you out.
  useEffect(() => {
    const token = getStoredToken();
    const storedBizId = window.localStorage.getItem(BIZ_KEY);
    const storedStaff = window.localStorage.getItem(STAFF_KEY);
    if (token && storedBizId && storedStaff) {
      setBusinessId(storedBizId);
      setStaff(JSON.parse(storedStaff));
    }
    setIsReady(true);
  }, []);

  async function login(bizId: string, email: string, password: string) {
    const res = await api.post<LoginResponse>(
      `/businesses/${bizId}/auth/login`,
      { email, password },
      { auth: false },
    );
    saveToken(res.accessToken);
    window.localStorage.setItem(BIZ_KEY, bizId);
    window.localStorage.setItem(STAFF_KEY, JSON.stringify(res.staff));
    setBusinessId(bizId);
    setStaff(res.staff);
    router.push('/');
  }

  function logout() {
    clearToken();
    window.localStorage.removeItem(BIZ_KEY);
    window.localStorage.removeItem(STAFF_KEY);
    setBusinessId(null);
    setStaff(null);
    router.push('/login');
  }

  return (
    <AuthContext.Provider value={{ businessId, staff, isReady, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
