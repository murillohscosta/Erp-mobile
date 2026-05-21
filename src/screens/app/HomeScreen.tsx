import { type JSX, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { authService } from '@/api/authService';
import { productService, customerService } from '@/api/inventoryService';
import type { RoleName } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { secureStorage } from '@/utils/secureStorage';
import type { AppStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<AppStackParamList, 'Home'>;

const ROLE_COLORS: Record<RoleName, { bg: string; text: string }> = {
  ADMIN: { bg: '#fef3c7', text: '#92400e' },
  GESTOR: { bg: '#dbeafe', text: '#1e40af' },
  OPERADOR: { bg: '#dcfce7', text: '#166534' },
};

interface Metrics {
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
}

export function HomeScreen(): JSX.Element {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const setUnauthenticated = useAuthStore((s) => s.setUnauthenticated);

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function load() {
      const result: Metrics = { totalProducts: 0, lowStockCount: 0, totalCustomers: 0 };
      try {
        if (hasPermission('PRODUCT_READ')) {
          const [all, low] = await Promise.all([
            productService.list({ size: 1, active: true }),
            productService.list({ size: 1, active: true, lowStock: true }),
          ]);
          result.totalProducts = all.totalElements;
          result.lowStockCount = low.totalElements;
        }
        if (hasPermission('CUSTOMER_READ')) {
          const c = await customerService.list({ size: 1, active: true });
          result.totalCustomers = c.totalElements;
        }
      } catch {
        // métricas são informativas; falha silenciosa
      }
      setMetrics(result);
    }
    void load();
  }, [hasPermission]);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    try {
      const refreshToken = await secureStorage.getRefreshToken();
      if (refreshToken) await authService.logout({ refreshToken }).catch(() => undefined);
    } finally {
      await secureStorage.clearAll();
      setUnauthenticated();
      setLoggingOut(false);
    }
  }

  const firstName = user?.name?.split(' ')[0] ?? 'usuário';

  const navItems = [
    { label: 'Produtos', screen: 'Products' as const, permission: 'PRODUCT_READ' as const, color: '#2563eb' },
    { label: 'Clientes', screen: 'Customers' as const, permission: 'CUSTOMER_READ' as const, color: '#16a34a' },
    { label: 'Categorias', screen: 'Categories' as const, permission: 'CATEGORY_READ' as const, color: '#7c3aed' },
    { label: 'Fornecedores', screen: 'Suppliers' as const, permission: 'SUPPLIER_READ' as const, color: '#d97706' },
    { label: 'Movimentações', screen: 'StockMovements' as const, permission: 'STOCK_MOVE' as const, color: '#0891b2' },
    { label: 'Pedidos', screen: 'Orders' as const, permission: 'ORDER_READ' as const, color: '#e11d48' },
    { label: 'Relatórios', screen: 'Reports' as const, permission: 'REPORT_READ' as const, color: '#0f766e' },
  ];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.headerCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.headerInfo}>
            <Text style={s.greeting}>Olá, {firstName}!</Text>
            <Text style={s.email}>{user?.email ?? ''}</Text>
          </View>
        </View>

        <View style={s.rolesRow}>
          {user?.roles.map((role) => {
            const c = ROLE_COLORS[role] ?? { bg: '#f1f5f9', text: '#475569' };
            return (
              <View key={role} style={[s.badge, { backgroundColor: c.bg }]}>
                <Text style={[s.badgeText, { color: c.text }]}>{role}</Text>
              </View>
            );
          })}
        </View>

        {/* Métricas */}
        {metrics && (
          <View style={s.metricsRow}>
            {hasPermission('PRODUCT_READ') && (
              <View style={s.metricCard}>
                <Text style={s.metricValue}>{metrics.totalProducts}</Text>
                <Text style={s.metricLabel}>Produtos ativos</Text>
              </View>
            )}
            {hasPermission('PRODUCT_READ') && (
              <View style={[s.metricCard, metrics.lowStockCount > 0 && s.metricCardWarn]}>
                <Text style={[s.metricValue, metrics.lowStockCount > 0 && s.metricValueWarn]}>
                  {metrics.lowStockCount}
                </Text>
                <Text style={s.metricLabel}>Estoque baixo</Text>
              </View>
            )}
            {hasPermission('CUSTOMER_READ') && (
              <View style={s.metricCard}>
                <Text style={s.metricValue}>{metrics.totalCustomers}</Text>
                <Text style={s.metricLabel}>Clientes ativos</Text>
              </View>
            )}
          </View>
        )}

        {/* Navegação por módulos */}
        <Text style={s.sectionTitle}>Módulos</Text>
        <View style={s.navGrid}>
          {navItems
            .filter((item) => hasPermission(item.permission))
            .map((item) => (
              <Pressable
                key={item.screen}
                style={({ pressed }) => [s.navCard, pressed && s.navCardPressed]}
                onPress={() => navigation.navigate(item.screen)}
                accessibilityRole="button"
              >
                <View style={[s.navDot, { backgroundColor: item.color }]} />
                <Text style={s.navLabel}>{item.label}</Text>
                <Text style={s.navArrow}>›</Text>
              </Pressable>
            ))}
        </View>

        {/* Logout */}
        <Pressable
          style={({ pressed }) => [s.logoutBtn, pressed && s.logoutBtnPressed, loggingOut && s.logoutBtnDisabled]}
          onPress={() => void handleLogout()}
          disabled={loggingOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
        >
          {loggingOut
            ? <ActivityIndicator color="#dc2626" size="small" />
            : <Text style={s.logoutText}>Sair</Text>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  scroll: { padding: 20, gap: 16 },
  headerCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 14, padding: 16, gap: 14,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#2563eb',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerInfo: { flex: 1, gap: 2 },
  greeting: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  email: { fontSize: 13, color: '#64748b' },
  rolesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  metricCardWarn: { backgroundColor: '#fffbeb', borderColor: '#fbbf24' },
  metricValue: { fontSize: 24, fontWeight: '800', color: '#0f172a' },
  metricValueWarn: { color: '#d97706' },
  metricLabel: { fontSize: 11, color: '#64748b', marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#64748b', letterSpacing: 0.8, textTransform: 'uppercase' },
  navGrid: { gap: 8 },
  navCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, padding: 16, gap: 12,
    borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  navCardPressed: { opacity: 0.75 },
  navDot: { width: 10, height: 10, borderRadius: 5 },
  navLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#0f172a' },
  navArrow: { fontSize: 20, color: '#94a3b8' },
  logoutBtn: {
    height: 48, borderRadius: 10, borderWidth: 1.5,
    borderColor: '#fca5a5', backgroundColor: '#fff5f5',
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  logoutBtnPressed: { opacity: 0.8 },
  logoutBtnDisabled: { opacity: 0.6 },
  logoutText: { color: '#dc2626', fontSize: 15, fontWeight: '700' },
});
