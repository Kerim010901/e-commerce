import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Permission, PublicUser } from '@/types';
import { useData } from './DataContext';
import { authService, toPublic, type RegisterInput } from '@/services/auth.service';
import { getToken } from '@/services/http';

interface AuthValue {
  user: PublicUser | null;
  isStaff: boolean;
  permissions: Permission[];
  can: (permission: Permission) => boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (input: RegisterInput) => Promise<PublicUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useData();
  const [userId, setUserId] = useState<string | null>(() => authService.sessionUserId(getToken()));

  // The user record is read live from the data layer so profile edits, role changes
  // and blocking take effect immediately.
  const record = userId ? db.users.find((u) => u.id === userId) : undefined;
  const user = record && record.status === 'active' ? toPublic(record) : null;

  const permissions = useMemo<Permission[]>(() => {
    if (!user || user.role === 'customer') return [];
    return db.staffRoles.find((r) => r.id === user.staffRoleId)?.permissions ?? [];
  }, [user, db.staffRoles]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password);
    setUserId(res.user.id);
    return res.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const res = await authService.register(input);
    setUserId(res.user.id);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUserId(null);
  }, []);

  const value: AuthValue = {
    user,
    isStaff: !!user && user.role !== 'customer',
    permissions,
    can: (p) => permissions.includes(p),
    login,
    register,
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
