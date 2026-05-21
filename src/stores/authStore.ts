import { create } from 'zustand';

import type { AuthUserSummary, PermissionName, RoleName } from '@/types/api';

export type AuthStatus = 'bootstrapping' | 'authenticated' | 'unauthenticated';

const ROLE_PERMISSIONS: Record<RoleName, PermissionName[]> = {
  ADMIN: [
    'USER_READ', 'USER_CREATE', 'USER_UPDATE', 'USER_DELETE',
    'ROLE_READ', 'ROLE_ASSIGN',
    'AUDIT_READ', 'REPORT_READ', 'SALES_OPERATE',
    'CATEGORY_READ', 'CATEGORY_CREATE', 'CATEGORY_UPDATE', 'CATEGORY_DELETE',
    'SUPPLIER_READ', 'SUPPLIER_CREATE', 'SUPPLIER_UPDATE', 'SUPPLIER_DELETE',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE', 'CUSTOMER_DELETE',
    'PRODUCT_READ', 'PRODUCT_CREATE', 'PRODUCT_UPDATE', 'PRODUCT_DELETE',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE', 'ORDER_CANCEL', 'ORDER_INVOICE',
  ],
  GESTOR: [
    'USER_READ', 'ROLE_READ', 'AUDIT_READ', 'REPORT_READ', 'SALES_OPERATE',
    'CATEGORY_READ', 'CATEGORY_CREATE', 'CATEGORY_UPDATE',
    'SUPPLIER_READ', 'SUPPLIER_CREATE', 'SUPPLIER_UPDATE',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE',
    'PRODUCT_READ', 'PRODUCT_CREATE', 'PRODUCT_UPDATE',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE', 'ORDER_CANCEL', 'ORDER_INVOICE',
  ],
  OPERADOR: [
    'SALES_OPERATE',
    'CATEGORY_READ', 'SUPPLIER_READ',
    'CUSTOMER_READ', 'CUSTOMER_CREATE', 'CUSTOMER_UPDATE',
    'PRODUCT_READ',
    'STOCK_MOVE',
    'ORDER_READ', 'ORDER_CREATE', 'ORDER_UPDATE',
  ],
};

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthUserSummary | null;
  setAuthenticated: (params: { accessToken: string; user: AuthUserSummary }) => void;
  setAccessToken: (accessToken: string) => void;
  setUnauthenticated: () => void;
  setBootstrapping: () => void;
  hasPermission: (permission: PermissionName) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'bootstrapping',
  accessToken: null,
  user: null,

  setAuthenticated: ({ accessToken, user }) =>
    set({ status: 'authenticated', accessToken, user }),

  setAccessToken: (accessToken) => set({ accessToken }),

  setUnauthenticated: () =>
    set({ status: 'unauthenticated', accessToken: null, user: null }),

  setBootstrapping: () => set({ status: 'bootstrapping' }),

  hasPermission: (permission: PermissionName) => {
    const { user } = get();
    if (!user) return false;
    return user.roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
  },
}));

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}
