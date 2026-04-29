import * as SecureStore from 'expo-secure-store';

import type { AuthUserSummary } from '@/types/api';

export const SECURE_KEYS = {
  accessToken: 'erp.accessToken',
  refreshToken: 'erp.refreshToken',
  userProfile: 'erp.userProfile',
} as const;

type SecureKey = (typeof SECURE_KEYS)[keyof typeof SECURE_KEYS];

async function setItem(key: SecureKey, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: SecureKey): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

async function removeItem(key: SecureKey): Promise<void> {
  await SecureStore.deleteItemAsync(key);
}

export const secureStorage = {
  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      setItem(SECURE_KEYS.accessToken, accessToken),
      setItem(SECURE_KEYS.refreshToken, refreshToken),
    ]);
  },

  async getAccessToken(): Promise<string | null> {
    return getItem(SECURE_KEYS.accessToken);
  },

  async getRefreshToken(): Promise<string | null> {
    return getItem(SECURE_KEYS.refreshToken);
  },

  async saveUserProfile(user: AuthUserSummary): Promise<void> {
    await setItem(SECURE_KEYS.userProfile, JSON.stringify(user));
  },

  async getUserProfile(): Promise<AuthUserSummary | null> {
    const raw = await getItem(SECURE_KEYS.userProfile);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUserSummary;
    } catch {
      return null;
    }
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      removeItem(SECURE_KEYS.accessToken),
      removeItem(SECURE_KEYS.refreshToken),
      removeItem(SECURE_KEYS.userProfile),
    ]);
  },
};
