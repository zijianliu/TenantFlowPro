import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserInfo {
  id: string;
  username: string;
  name: string;
  email: string;
  tenantId: string;
  tenantName: string;
  isSuperAdmin: boolean;
  permissions?: string[];
}

interface AuthState {
  token: string | null;
  user: UserInfo | null;
  permissions: string[];
  setToken: (token: string) => void;
  setUser: (user: UserInfo) => void;
  setPermissions: (permissions: string[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      permissions: [],
      setToken: (token) => set({ token }),
      setUser: (user) => set({ user }),
      setPermissions: (permissions) => set({ permissions }),
      logout: () => set({ token: null, user: null, permissions: [] }),
    }),
    {
      name: 'auth-storage',
    }
  )
);

export const hasPermission = (permission: string): boolean => {
  const state = useAuthStore.getState();
  if (state.user?.isSuperAdmin) return true;
  return state.permissions.includes(permission);
};
