import { create } from 'zustand';

import type { AuthUserSummary } from '@/types/api';

export type AuthStatus = 'bootstrapping' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthUserSummary | null;
  setAuthenticated: (params: { accessToken: string; user: AuthUserSummary }) => void;
  setAccessToken: (accessToken: string) => void;
  setUnauthenticated: () => void;
  setBootstrapping: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'bootstrapping',
  accessToken: null,
  user: null,
  setAuthenticated: ({ accessToken, user }) =>
    set({ status: 'authenticated', accessToken, user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setUnauthenticated: () => set({ status: 'unauthenticated', accessToken: null, user: null }),
  setBootstrapping: () => set({ status: 'bootstrapping' }),
}));

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}
