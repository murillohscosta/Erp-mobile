import { useEffect } from 'react';

import { authService } from '@/api/authService';
import { useAuthStore } from '@/stores/authStore';
import { secureStorage } from '@/utils/secureStorage';

export function useAuthBootstrap(): void {
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap(): Promise<void> {
      const [accessToken, refreshToken, cachedUser] = await Promise.all([
        secureStorage.getAccessToken(),
        secureStorage.getRefreshToken(),
        secureStorage.getUserProfile(),
      ]);

      if (!refreshToken) {
        if (!cancelled) setUnauthenticated();
        return;
      }

      if (accessToken && cachedUser) {
        useAuthStore.setState({ accessToken });
        try {
          const user = await authService.me();
          if (cancelled) return;
          await secureStorage.saveUserProfile({
            id: user.id,
            email: user.email,
            name: user.name,
            roles: user.roles,
          });
          setAuthenticated({
            accessToken,
            user: { id: user.id, email: user.email, name: user.name, roles: user.roles },
          });
          return;
        } catch {
          // Cai no fluxo de refresh abaixo
        }
      }

      try {
        const refreshed = await authService.refresh({ refreshToken });
        await secureStorage.saveTokens(refreshed.accessToken, refreshed.refreshToken);
        useAuthStore.setState({ accessToken: refreshed.accessToken });

        const user = await authService.me();
        if (cancelled) return;
        const summary = { id: user.id, email: user.email, name: user.name, roles: user.roles };
        await secureStorage.saveUserProfile(summary);
        setAuthenticated({ accessToken: refreshed.accessToken, user: summary });
      } catch {
        if (cancelled) return;
        await secureStorage.clearAll();
        setUnauthenticated();
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [setAuthenticated, setUnauthenticated]);
}
