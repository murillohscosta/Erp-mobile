import { type JSX, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { reportService } from '@/api/reportService';
import type { DashboardDto, InventoryReportDto } from '@/types/api';
import { friendlyErrorMessage } from '@/utils/errorMessages';

const fmt = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });

const fmtNum = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });

function MetricCard({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <View style={[styles.metricCard, highlight && styles.metricCardHighlight]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, highlight && styles.metricValueHighlight]}>{value}</Text>
      {sub ? <Text style={styles.metricSub}>{sub}</Text> : null}
    </View>
  );
}

export function ReportsScreen(): JSX.Element {
  const [dashboard, setDashboard] = useState<DashboardDto | null>(null);
  const [inventory, setInventory] = useState<InventoryReportDto | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [d, i] = await Promise.all([
        reportService.getDashboard(),
        reportService.getInventoryReport(),
      ]);
      setDashboard(d);
      setInventory(i);
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { void load(); }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!dashboard || !inventory) return <View />;

  const revenueGrowth =
    dashboard.revenue.lastMonth > 0
      ? (((dashboard.revenue.thisMonth - dashboard.revenue.lastMonth) / dashboard.revenue.lastMonth) * 100).toFixed(1)
      : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(true); }} />}
    >
      <Text style={styles.sectionTitle}>Visão Geral</Text>

      <View style={styles.row}>
        <MetricCard
          label="Receita do mês"
          value={fmt(dashboard.revenue.thisMonth)}
          sub={revenueGrowth != null ? `${revenueGrowth}% vs mês anterior` : undefined}
          highlight
        />
        <MetricCard label="Ticket médio" value={fmt(dashboard.averageTicket)} />
      </View>

      <View style={styles.row}>
        <MetricCard
          label="Pedidos este mês"
          value={dashboard.orders.thisMonth.toString()}
          sub={`${dashboard.orders.total} total`}
        />
        <MetricCard label="Receita total" value={fmt(dashboard.revenue.total)} />
      </View>

      <Text style={styles.sectionTitle}>Inventário</Text>
      <View style={styles.row}>
        <MetricCard
          label="Produtos ativos"
          value={dashboard.inventory.totalProducts.toString()}
          sub={`${dashboard.inventory.lowStockCount} estoque baixo`}
        />
        <MetricCard label="Valor em estoque" value={fmt(dashboard.inventory.totalValue)} />
      </View>

      <Text style={styles.sectionTitle}>Clientes</Text>
      <View style={styles.row}>
        <MetricCard label="Clientes ativos" value={dashboard.customers.total.toString()} />
        <MetricCard label="Novos este mês" value={dashboard.customers.newThisMonth.toString()} />
      </View>

      {/* Pedidos por status */}
      <Text style={styles.sectionTitle}>Pedidos por Status</Text>
      <View style={styles.card}>
        {(
          [
            ['RASCUNHO', '#94a3b8'],
            ['CONFIRMADO', '#3b82f6'],
            ['FATURADO', '#10b981'],
            ['CANCELADO', '#ef4444'],
          ] as const
        ).map(([status, color]) => {
          const count = dashboard.orders.byStatus[status] ?? 0;
          const total = dashboard.orders.total || 1;
          const pct = Math.round((count / total) * 100);
          return (
            <View key={status} style={styles.statusRow}>
              <Text style={styles.statusLabel}>{status}</Text>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
              </View>
              <Text style={styles.statusCount}>{count}</Text>
            </View>
          );
        })}
      </View>

      {/* Top produtos */}
      {dashboard.topProducts.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Top Produtos</Text>
          <View style={styles.card}>
            {dashboard.topProducts.map((p, idx) => (
              <View key={p.productId} style={[styles.listRow, idx > 0 && styles.divider]}>
                <View style={styles.listMain}>
                  <Text style={styles.listName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.listSub}>{p.sku} · {fmtNum(p.totalUnitsSold)} un.</Text>
                </View>
                <Text style={styles.listValue}>{fmt(p.totalRevenue)}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Estoque baixo */}
      {inventory.lowStockProducts.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>
            Estoque Baixo ({inventory.lowStockProducts.length})
          </Text>
          <View style={styles.card}>
            {inventory.lowStockProducts.slice(0, 8).map((p, idx) => (
              <View key={p.productId} style={[styles.listRow, idx > 0 && styles.divider]}>
                <View style={styles.listMain}>
                  <Text style={styles.listName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.listSub}>{p.sku}</Text>
                </View>
                <View style={styles.stockInfo}>
                  <Text style={[styles.stockCurrent, p.currentStock === 0 && styles.stockZero]}>
                    {fmtNum(p.currentStock)}
                  </Text>
                  <Text style={styles.stockMin}>/{fmtNum(p.minStock)}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 32 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#dc2626', textAlign: 'center', fontSize: 14 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  metricCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 4,
  },
  metricCardHighlight: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  metricLabel: { fontSize: 11, color: '#64748b', fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.3 },
  metricValue: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginTop: 2 },
  metricValueHighlight: { color: '#1d4ed8' },
  metricSub: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 4,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  statusLabel: { width: 90, fontSize: 12, fontWeight: '600', color: '#475569' },
  barBg: { flex: 1, height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  statusCount: { width: 36, fontSize: 12, color: '#64748b', textAlign: 'right' },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  listMain: { flex: 1 },
  listName: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  listSub: { fontSize: 11, color: '#94a3b8', marginTop: 1 },
  listValue: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  stockInfo: { flexDirection: 'row', alignItems: 'baseline' },
  stockCurrent: { fontSize: 14, fontWeight: '700', color: '#d97706' },
  stockZero: { color: '#dc2626' },
  stockMin: { fontSize: 12, color: '#94a3b8' },
});
