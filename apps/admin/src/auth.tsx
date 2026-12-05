import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AdminMe, AdminPermission } from '@marra/shared';
import { api, setUnauthorizedHandler, token } from './api';

interface Auth {
  me: AdminMe | null;
  booting: boolean;
  login: (email: string, password: string, totp?: string) => Promise<void>;
  logout: () => void;
  can: (p: AdminPermission) => boolean;
}
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<AdminMe | null>(null);
  const [booting, setBooting] = useState(true);
  const logout = useCallback(() => {
    token.set(null);
    setMe(null);
  }, []);
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!token.get()) return setBooting(false);
    api<AdminMe>('/me')
      .then(setMe)
      .catch(() => token.set(null))
      .finally(() => setBooting(false));
  }, [logout]);
  const login = async (email: string, password: string, totp?: string) => {
    const r = await api<{ token: string; admin: AdminMe }>('/auth/login', { body: { email, password, totp: totp ?? '' } });
    token.set(r.token);
    setMe(r.admin);
  };
  return <Ctx.Provider value={{ me, booting, login, logout, can: (p) => !!me?.permissions.includes(p) }}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const c = useContext(Ctx);
  if (!c) throw new Error('AuthProvider yo\'q');
  return c;
}
