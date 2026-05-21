import { type JSX, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { orderService } from '@/api/orderService';
import { customerService } from '@/api/inventoryService';
import type { Customer, OrderStatus, OrderSummary } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { friendlyErrorMessage } from '@/utils/errorMessages';
import type { AppStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Orders'>;

const PAGE_SIZE = 20;

const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string }> = {
  RASCUNHO: { label: 'Rascunho', bg: '#f1f5f9', text: '#64748b' },
  CONFIRMADO: { label: 'Confirmado', bg: '#dbeafe', text: '#1e40af' },
  FATURADO: { label: 'Faturado', bg: '#dcfce7', text: '#16a34a' },
  CANCELADO: { label: 'Cancelado', bg: '#fee2e2', text: '#dc2626' },
};

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export function OrdersScreen({ navigation }: Props): JSX.Element {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [createModal, setCreateModal] = useState(false);
  const [fCustomerId, setFCustomerId] = useState('');
  const [fNotes, setFNotes] = useState('');
  const [fDiscount, setFDiscount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  const fetchPage = useCallback(async (p: number, status: OrderStatus | 'ALL', reset: boolean) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { page: p, size: PAGE_SIZE };
      if (status !== 'ALL') params.status = status;
      const res = await orderService.list(params);
      setOrders((prev) => reset ? res.content : [...prev, ...res.content]);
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
    void fetchPage(0, statusFilter, true);
  }, [statusFilter, fetchPage]);

  useEffect(() => {
    void customerService.list({ active: true, size: 200 }).then((r) => setCustomers(r.content));
  }, []);

  function loadMore() {
    if (!loadingMore && hasMore) void fetchPage(page + 1, statusFilter, false);
  }

  async function createOrder() {
    if (!fCustomerId) { setFormError('Selecione um cliente.'); return; }
    setSaving(true); setFormError(null);
    try {
      const order = await orderService.create({
        customerId: fCustomerId,
        notes: fNotes.trim() || undefined,
        discount: fDiscount ? Number(fDiscount) : undefined,
      });
      setCreateModal(false);
      navigation.navigate('OrderDetail', { orderId: order.id });
    } catch (e) {
      setFormError(friendlyErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function openCreate() {
    setFCustomerId(''); setFNotes(''); setFDiscount(''); setFormError(null); setCustomerSearch('');
    setCreateModal(true);
  }

  const filteredCustomers = customers.filter((c) =>
    !customerSearch || c.name.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const statusOptions: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'Todos' },
    { value: 'RASCUNHO', label: 'Rascunho' },
    { value: 'CONFIRMADO', label: 'Confirmado' },
    { value: 'FATURADO', label: 'Faturado' },
    { value: 'CANCELADO', label: 'Cancelado' },
  ];

  function renderOrder({ item }: { item: OrderSummary }) {
    const cfg = STATUS_CONFIG[item.status];
    return (
      <Pressable style={s.card} onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}>
        <View style={s.cardTop}>
          <Text style={s.orderNum}>{item.orderNumber}</Text>
          <View style={[s.badge, { backgroundColor: cfg.bg }]}>
            <Text style={[s.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
          </View>
        </View>
        <Text style={s.customerName}>{item.customer.name}</Text>
        <Text style={s.doc}>{item.customer.document}</Text>
        <View style={s.cardBottom}>
          <Text style={s.total}>{BRL.format(item.total)}</Text>
          <Text style={s.date}>{formatDate(item.createdAt)}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      {/* Toolbar */}
      <View style={s.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {statusOptions.map((opt) => (
            <Pressable
              key={opt.value}
              style={[s.filterBtn, statusFilter === opt.value && s.filterBtnActive]}
              onPress={() => setStatusFilter(opt.value)}
            >
              <Text style={[s.filterText, statusFilter === opt.value && s.filterTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {hasPermission('ORDER_CREATE') && (
          <Pressable style={s.addBtn} onPress={openCreate}>
            <Text style={s.addBtnText}>+ Novo</Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable onPress={() => void fetchPage(0, statusFilter, true)}>
            <Text style={s.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          renderItem={renderOrder}
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>Nenhum pedido encontrado.</Text>}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color="#2563eb" style={{ margin: 16 }} /> : null}
        />
      )}

      {/* Create order modal */}
      <Modal visible={createModal} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Novo Pedido</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.label}>Buscar cliente</Text>
              <TextInput
                style={s.input}
                value={customerSearch}
                onChangeText={setCustomerSearch}
                placeholder="Digite o nome..."
                placeholderTextColor="#94a3b8"
              />
              <ScrollView style={s.customerList} nestedScrollEnabled>
                {filteredCustomers.map((c) => (
                  <Pressable
                    key={c.id}
                    style={[s.customerItem, fCustomerId === c.id && s.customerItemSelected]}
                    onPress={() => setFCustomerId(c.id)}
                  >
                    <Text style={[s.customerItemName, fCustomerId === c.id && s.customerItemNameSelected]}>
                      {c.name}
                    </Text>
                    <Text style={s.customerItemDoc}>{c.document}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.label}>Desconto (R$)</Text>
              <TextInput
                style={s.input}
                value={fDiscount}
                onChangeText={setFDiscount}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor="#94a3b8"
              />

              <Text style={s.label}>Observações</Text>
              <TextInput
                style={[s.input, s.inputTall]}
                value={fNotes}
                onChangeText={setFNotes}
                placeholder="Observações do pedido..."
                placeholderTextColor="#94a3b8"
                multiline
                numberOfLines={3}
              />

              {formError && <Text style={s.formError}>{formError}</Text>}

              <View style={s.modalActions}>
                <Pressable style={s.cancelBtn} onPress={() => setCreateModal(false)}>
                  <Text style={s.cancelText}>Cancelar</Text>
                </Pressable>
                <Pressable style={[s.saveBtn, saving && s.saveBtnDisabled]} onPress={() => void createOrder()} disabled={saving}>
                  <Text style={s.saveText}>{saving ? 'Criando...' : 'Criar'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  toolbar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingRight: 12 },
  filterRow: { gap: 6, padding: 10 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#fff' },
  filterBtnActive: { backgroundColor: '#1e293b', borderColor: '#1e293b' },
  filterText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  filterTextActive: { color: '#fff' },
  addBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#2563eb', borderRadius: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  list: { padding: 12, gap: 10 },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 40, fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderNum: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  customerName: { fontSize: 15, fontWeight: '600', color: '#0f172a', marginTop: 4 },
  doc: { fontSize: 11, color: '#94a3b8' },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  total: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  date: { fontSize: 12, color: '#94a3b8' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '85%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 12, fontSize: 14, color: '#0f172a' },
  inputTall: { height: 72, paddingTop: 10, textAlignVertical: 'top' },
  customerList: { maxHeight: 160, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 4 },
  customerItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  customerItemSelected: { backgroundColor: '#eff6ff' },
  customerItemName: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  customerItemNameSelected: { color: '#2563eb' },
  customerItemDoc: { fontSize: 11, color: '#94a3b8' },
  formError: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20, paddingBottom: 8 },
  cancelBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  saveBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
