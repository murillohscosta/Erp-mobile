import { type JSX, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { stockMovementService } from '@/api/inventoryService';
import type { StockMovement, StockMovementType } from '@/types/api';
import { friendlyErrorMessage } from '@/utils/errorMessages';

const PAGE_SIZE = 20;

const TYPE_CONFIG: Record<StockMovementType, { label: string; bg: string; text: string }> = {
  ENTRADA: { label: 'Entrada', bg: '#dcfce7', text: '#16a34a' },
  SAIDA: { label: 'Saída', bg: '#fee2e2', text: '#dc2626' },
  AJUSTE: { label: 'Ajuste', bg: '#dbeafe', text: '#1e40af' },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) +
    ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

type FilterType = 'ALL' | StockMovementType;

export function StockMovementsScreen(): JSX.Element {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [filter, setFilter] = useState<FilterType>('ALL');

  const fetchPage = useCallback(async (p: number, type: FilterType, reset: boolean) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { page: p, size: PAGE_SIZE };
      if (type !== 'ALL') params.type = type;
      const res = await stockMovementService.list(params);
      setMovements((prev) => reset ? res.content : [...prev, ...res.content]);
      setHasMore(p + 1 < res.totalPages);
      setPage(p);
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void fetchPage(0, filter, true);
  }, [filter, fetchPage]);

  function loadMore() {
    if (!loadingMore && hasMore) void fetchPage(page + 1, filter, false);
  }

  function renderMovement({ item }: { item: StockMovement }) {
    const cfg = TYPE_CONFIG[item.type];
    return (
      <View style={s.card}>
        <View style={s.cardHeader}>
          <View style={[s.typeBadge, { backgroundColor: cfg.bg }]}>
            <Text style={[s.typeText, { color: cfg.text }]}>{cfg.label}</Text>
          </View>
          <Text style={s.date}>{formatDate(item.createdAt)}</Text>
        </View>
        <Text style={s.productName}>{item.product.name}</Text>
        <Text style={s.sku}>{item.product.sku}</Text>
        <View style={s.stockRow}>
          <Text style={s.stockNum}>{item.quantity}</Text>
          <Text style={s.stockArrow}> · {item.previousStock} → {item.newStock}</Text>
        </View>
        {item.reason && <Text style={s.reason}>{item.reason}</Text>}
        {item.referenceDocument && (
          <Text style={s.refDoc}>Ref: {item.referenceDocument}</Text>
        )}
      </View>
    );
  }

  const filterOptions: { value: FilterType; label: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'ENTRADA', label: 'Entradas' },
    { value: 'SAIDA', label: 'Saídas' },
    { value: 'AJUSTE', label: 'Ajustes' },
  ];

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.filterRow}>
        {filterOptions.map((opt) => (
          <Pressable
            key={opt.value}
            style={[s.filterBtn, filter === opt.value && s.filterBtnActive]}
            onPress={() => setFilter(opt.value)}
          >
            <Text style={[s.filterText, filter === opt.value && s.filterTextActive]}>{opt.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable onPress={() => void fetchPage(0, filter, true)}>
            <Text style={s.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={movements}
          keyExtractor={(m) => m.id}
          renderItem={renderMovement}
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>Nenhuma movimentação encontrada.</Text>}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color="#2563eb" style={{ margin: 16 }} /> : null}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  filterRow: { flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  filterBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  filterBtnActive: { backgroundColor: '#1e293b', borderColor: '#1e293b' },
  filterText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  filterTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  list: { padding: 12, gap: 10 },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 40, fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  typeText: { fontSize: 12, fontWeight: '700' },
  date: { fontSize: 11, color: '#94a3b8' },
  productName: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  sku: { fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' },
  stockRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  stockNum: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  stockArrow: { fontSize: 13, color: '#64748b' },
  reason: { fontSize: 13, color: '#475569', marginTop: 2 },
  refDoc: { fontSize: 12, color: '#94a3b8' },
});
