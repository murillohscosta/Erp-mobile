import { type JSX, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { authService } from '@/api/authService';
import type { RoleName } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { secureStorage } from '@/utils/secureStorage';

const ROLE_COLORS: Record<RoleName, { bg: string; text: string }> = {
  ADMIN: { bg: '#fef3c7', text: '#92400e' },
  GESTOR: { bg: '#dbeafe', text: '#1e40af' },
  OPERADOR: { bg: '#dcfce7', text: '#166534' },
};

export function HomeScreen(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    try {
      const refreshToken = await secureStorage.getRefreshToken();
      if (refreshToken) {
        await authService.logout({ refreshToken }).catch(() => undefined);
      }
    } finally {
      await secureStorage.clearAll();
      setUnauthenticated();
      setLoggingOut(false);
    }
  }

  const firstName = user?.name?.split(' ')[0] ?? 'usuário';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={styles.avatarBox}>
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.greeting}>Olá, {firstName}!</Text>
            <Text style={styles.email}>{user?.email ?? ''}</Text>
          </View>
        </View>

        <View style={styles.rolesRow}>
          {user?.roles.map((role) => {
            const colors = ROLE_COLORS[role] ?? { bg: '#f1f5f9', text: '#475569' };
            return (
              <View key={role} style={[styles.roleBadge, { backgroundColor: colors.bg }]}>
                <Text style={[styles.roleBadgeText, { color: colors.text }]}>{role}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>ERP Omnichannel</Text>
          <Text style={styles.welcomeDesc}>
            Sistema integrado de gestão para e-commerce. Gerencie produtos, pedidos, estoque e
            integrações com Mercado Livre e Shopee em um único lugar.
          </Text>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Etapa 1 — Base Estrutural e Segurança (RBAC + JWT)</Text>
          </View>
        </View>

        <Pressable
          style={[styles.logoutButton, loggingOut ? styles.logoutButtonDisabled : null]}
          onPress={() => void handleLogout()}
          disabled={loggingOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
        >
          {loggingOut ? (
            <ActivityIndicator color="#dc2626" size="small" />
          ) : (
            <Text style={styles.logoutText}>Sair</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scroll: {
    padding: 20,
    gap: 16,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  email: {
    fontSize: 13,
    color: '#64748b',
  },
  rolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  welcomeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  welcomeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  welcomeDesc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  statusText: {
    fontSize: 12,
    color: '#64748b',
    flex: 1,
  },
  logoutButton: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    backgroundColor: '#fff5f5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  logoutButtonDisabled: {
    opacity: 0.6,
  },
  logoutText: {
    color: '#dc2626',
    fontSize: 15,
    fontWeight: '700',
  },
});
