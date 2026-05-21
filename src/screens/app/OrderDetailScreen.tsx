import { type JSX, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { productService } from '@/api/inventoryService';
import type { Order, OrderItem, OrderStatus, Product } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { friendlyErrorMessage } from '@/utils/errorMessages';
import type { AppStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'OrderDetail'>;

const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string }> = {
  RASCUNHO: { label: 'Rascunho', bg: '#f1f5f9', text: '#64748b' },
  CONFIRMADO: { label: 'Confirmado', bg: '#dbeafe', text: '#1e40af' },
  FATURADO: { label: 'Faturado', bg: '#dcfce7', text: '#16a34a' },
  CANCELADO: { label: 'Cancelado', bg: '#fee2e2', text: '#dc2626' },
};

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function OrderDetailScreen({ route, navigation }: Props): JSX.Element {
  const { orderId } = route.params;
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [addItemModal, setAddItemModal] = useState(false);
  const [editItemModal, setEditItemModal] = useState<OrderItem | null>(null);
  const [cancelModal, setCancelModal] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  // Add item form state
  const [fProductId, setFProductId] = useState('');
  const [fQty, setFQty] = useState('1');
  const [fPrice, setFPrice] = useState('');

  // Edit item form state
  const [fEditQty, setFEditQty] = useState('');
  const [fEditPrice, setFEditPrice] = useState('');

  // Cancel form state
  const [fReason, setFReason] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const o = await orderService.get(orderId);
      setOrder(o);
      navigation.setOptions({ title: o.orderNumber });
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [orderId, navigation]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    void productService.list({ active: true, size: 200 }).then((r) => setProducts(r.content));
  }, []);

  const isEditable = order?.status === 'RASCUNHO';

  async function addItem() {
    if (!fProductId) { setFormError('Selecione um produto.'); return; }
    const qty = Number(fQty);
    const price = Number(fPrice);
    if (!qty || qty <= 0) { setFormError('Quantidade inválida.'); return; }
    if (price < 0) { setFormError('Preço inválido.'); return; }
    setActionLoading(true); setFormError(null);
    try {
      const updated = await orderService.addItem(orderId, { productId: fProductId, quantity: qty, unitPrice: price });
      setOrder(updated);
      setAddItemModal(false);
    } catch (e) { setFormError(friendlyErrorMessage(e)); }
    finally { setActionLoading(false); }
  }

  async function editItem() {
    if (!editItemModal) return;
    const qty = Number(fEditQty);
    const price = Number(fEditPrice);
    if (!qty || qty <= 0) { setFormError('Quantidade inválida.'); return; }
    setActionLoading(true); setFormError(null);
    try {
      const updated = await orderService.updateItem(orderId, editItemModal.id, { quantity: qty, unitPrice: price });
      setOrder(updated);
      setEditItemModal(null);
    } catch (e) { setFormError(friendlyErrorMessage(e)); }
    finally { setActionLoading(false); }
  }

  function removeItem(itemId: string) {
    Alert.alert('Remover item', 'Remover este item do pedido?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover', style: 'destructive',
        onPress: async () => {
          try {
            const updated = await orderService.removeItem(orderId, itemId);
            setOrder(updated);
          } catch (e) { Alert.alert('Erro', friendlyErrorMessage(e)); }
        },
      },
    ]);
  }

  function confirmOrder() {
    if (!order || order.items.length === 0) {
      Alert.alert('Sem itens', 'Adicione ao menos um item antes de confirmar.');
      return;
    }
    Alert.alert('Confirmar pedido', 'Não será possível adicionar ou remover itens após a confirmação.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: async () => {
          setActionLoading(true);
          try { setOrder(await orderService.confirm(orderId)); }
          catch (e) { Alert.alert('Erro', friendlyErrorMessage(e)); }
          finally { setActionLoading(false); }
        },
      },
    ]);
  }

  function invoiceOrder() {
    Alert.alert('Faturar pedido', 'O estoque dos produtos será baixado automaticamente. Continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Faturar',
        onPress: async () => {
          setActionLoading(true);
          try { setOrder(await orderService.invoice(orderId)); }
          catch (e) { Alert.alert('Erro', friendlyErrorMessage(e)); }
          finally { setActionLoading(false); }
        },
      },
    ]);
  }

  async function cancelOrder() {
    if (!fReason.trim()) { setFormError('Informe o motivo do cancelamento.'); return; }
    setActionLoading(true); setFormError(null);
    try {
      setOrder(await orderService.cancel(orderId, { reason: fReason.trim() }));
      setCancelModal(false);
    } catch (e) { setFormError(friendlyErrorMessage(e)); }
    finally { setActionLoading(false); }
  }

  const filteredProducts = products.filter((p) =>
    !productSearch || p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator size="large" color="#2563eb" /></View>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Text style={s.errorText}>{error ?? 'Pedido não encontrado.'}</Text>
          <Pressable onPress={load}><Text style={s.retryText}>Tentar novamente</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const cfg = STATUS_CONFIG[order.status];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        {/* Status + info */}
        <View style={s.headerCard}>
          <View style={s.headerRow}>
            <Text style={s.orderNum}>{order.orderNumber}</Text>
            <View style={[s.badge, { backgroundColor: cfg.bg }]}>
              <Text style={[s.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
            </View>
          </View>
          <Text style={s.customerName}>{order.customer.name}</Text>
          <Text style={s.customerDoc}>{order.customer.document}</Text>
          {order.notes && <Text style={s.notes}>{order.notes}</Text>}
          {order.status === 'CANCELADO' && order.cancellationReason && (
            <Text style={s.cancellationReason}>Cancelado: {order.cancellationReason}</Text>
          )}
        </View>

        {/* Financial summary */}
        <View style={s.summaryCard}>
          <View style={s.summaryRow}>
            <Text style={s.summaryLabel}>Subtotal</Text>
            <Text style={s.summaryValue}>{BRL.format(order.subtotal)}</Text>
          </View>
          <View style={s.summaryRow}>
            <Text style={s.summaryLabel}>Desconto</Text>
            <Text style={s.summaryValue}>- {BRL.format(order.discount)}</Text>
          </View>
          <View style={[s.summaryRow, s.summaryTotal]}>
            <Text style={s.summaryTotalLabel}>Total</Text>
            <Text style={s.summaryTotalValue}>{BRL.format(order.total)}</Text>
          </View>
        </View>

        {/* Items */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Itens ({order.items.length})</Text>
          {isEditable && hasPermission('ORDER_UPDATE') && (
            <Pressable style={s.addItemBtn} onPress={() => {
              setFProductId(''); setFQty('1'); setFPrice(''); setProductSearch(''); setFormError(null);
              setAddItemModal(true);
            }}>
              <Text style={s.addItemBtnText}>+ Item</Text>
            </Pressable>
          )}
        </View>

        {order.items.length === 0 ? (
          <View style={s.emptyItems}>
            <Text style={s.emptyText}>Nenhum item adicionado.</Text>
          </View>
        ) : (
          order.items.map((item) => (
            <View key={item.id} style={s.itemCard}>
              <View style={s.itemHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{item.product.name}</Text>
                  <Text style={s.itemSku}>{item.product.sku}</Text>
                </View>
                {isEditable && hasPermission('ORDER_UPDATE') && (
                  <View style={s.itemActions}>
                    <Pressable style={s.itemActionBtn} onPress={() => {
                      setFEditQty(String(item.quantity));
                      setFEditPrice(String(item.unitPrice));
                      setFormError(null);
                      setEditItemModal(item);
                    }}>
                      <Text style={s.itemActionEdit}>Editar</Text>
                    </Pressable>
                    <Pressable style={s.itemActionBtn} onPress={() => removeItem(item.id)}>
                      <Text style={s.itemActionRemove}>Remover</Text>
                    </Pressable>
                  </View>
                )}
              </View>
              <View style={s.itemPriceRow}>
                <Text style={s.itemQty}>{item.quantity}x {BRL.format(item.unitPrice)}</Text>
                <Text style={s.itemSubtotal}>{BRL.format(item.subtotal)}</Text>
              </View>
            </View>
          ))
        )}

        {/* Action buttons */}
        <View style={s.actions}>
          {order.status === 'RASCUNHO' && hasPermission('ORDER_UPDATE') && (
            <Pressable style={s.confirmBtn} onPress={confirmOrder} disabled={actionLoading}>
              <Text style={s.confirmBtnText}>Confirmar Pedido</Text>
            </Pressable>
          )}
          {order.status === 'CONFIRMADO' && hasPermission('ORDER_INVOICE') && (
            <Pressable style={s.invoiceBtn} onPress={invoiceOrder} disabled={actionLoading}>
              <Text style={s.invoiceBtnText}>Faturar Pedido</Text>
            </Pressable>
          )}
          {(order.status === 'RASCUNHO' || order.status === 'CONFIRMADO') && hasPermission('ORDER_CANCEL') && (
            <Pressable style={s.cancelOrderBtn} onPress={() => { setFReason(''); setFormError(null); setCancelModal(true); }}>
              <Text style={s.cancelOrderBtnText}>Cancelar Pedido</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Add item modal */}
      <Modal visible={addItemModal} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Adicionar Item</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.label}>Produto *</Text>
              <TextInput
                style={s.input}
                value={productSearch}
                onChangeText={setProductSearch}
                placeholder="Buscar produto..."
                placeholderTextColor="#94a3b8"
              />
              <ScrollView style={s.selectList} nestedScrollEnabled>
                {filteredProducts.map((p) => (
                  <Pressable
                    key={p.id}
                    style={[s.selectItem, fProductId === p.id && s.selectItemActive]}
                    onPress={() => {
                      setFProductId(p.id);
                      setFPrice(String(p.salePrice));
                    }}
                  >
                    <Text style={[s.selectItemName, fProductId === p.id && s.selectItemNameActive]}>
                      {p.name}
                    </Text>
                    <Text style={s.selectItemMeta}>{p.sku} · estoque: {p.currentStock}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.label}>Quantidade *</Text>
              <TextInput style={s.input} value={fQty} onChangeText={setFQty}
                keyboardType="numeric" placeholder="1" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Preço Unitário *</Text>
              <TextInput style={s.input} value={fPrice} onChangeText={setFPrice}
                keyboardType="numeric" placeholder="0.00" placeholderTextColor="#94a3b8" />

              {formError && <Text style={s.formError}>{formError}</Text>}

              <View style={s.modalActions}>
                <Pressable style={s.mCancelBtn} onPress={() => setAddItemModal(false)}>
                  <Text style={s.mCancelText}>Cancelar</Text>
                </Pressable>
                <Pressable style={[s.mSaveBtn, actionLoading && s.mSaveBtnDisabled]}
                  onPress={() => void addItem()} disabled={actionLoading}>
                  <Text style={s.mSaveText}>{actionLoading ? 'Adicionando...' : 'Adicionar'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit item modal */}
      <Modal visible={!!editItemModal} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Editar Item</Text>
            {editItemModal && (
              <Text style={s.editItemName}>{editItemModal.product.name}</Text>
            )}
            <Text style={s.label}>Quantidade *</Text>
            <TextInput style={s.input} value={fEditQty} onChangeText={setFEditQty}
              keyboardType="numeric" placeholder="1" placeholderTextColor="#94a3b8" />

            <Text style={s.label}>Preço Unitário *</Text>
            <TextInput style={s.input} value={fEditPrice} onChangeText={setFEditPrice}
              keyboardType="numeric" placeholder="0.00" placeholderTextColor="#94a3b8" />

            {formError && <Text style={s.formError}>{formError}</Text>}

            <View style={s.modalActions}>
              <Pressable style={s.mCancelBtn} onPress={() => setEditItemModal(null)}>
                <Text style={s.mCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable style={[s.mSaveBtn, actionLoading && s.mSaveBtnDisabled]}
                onPress={() => void editItem()} disabled={actionLoading}>
                <Text style={s.mSaveText}>{actionLoading ? 'Salvando...' : 'Salvar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Cancel modal */}
      <Modal visible={cancelModal} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Cancelar Pedido</Text>
            <Text style={s.cancelWarning}>Informe o motivo. Esta ação não pode ser desfeita.</Text>
            <Text style={s.label}>Motivo *</Text>
            <TextInput
              style={[s.input, s.inputTall]}
              value={fReason}
              onChangeText={setFReason}
              placeholder="Ex: Solicitação do cliente"
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
            />
            {formError && <Text style={s.formError}>{formError}</Text>}
            <View style={s.modalActions}>
              <Pressable style={s.mCancelBtn} onPress={() => setCancelModal(false)}>
                <Text style={s.mCancelText}>Voltar</Text>
              </Pressable>
              <Pressable style={[s.mDangerBtn, actionLoading && s.mSaveBtnDisabled]}
                onPress={() => void cancelOrder()} disabled={actionLoading}>
                <Text style={s.mDangerText}>{actionLoading ? 'Cancelando...' : 'Confirmar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  content: { padding: 12, gap: 12 },
  headerCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderNum: { fontFamily: 'monospace', fontSize: 16, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  customerName: { fontSize: 15, fontWeight: '600', color: '#0f172a', marginTop: 4 },
  customerDoc: { fontSize: 12, color: '#94a3b8' },
  notes: { fontSize: 13, color: '#64748b', marginTop: 4, fontStyle: 'italic' },
  cancellationReason: { fontSize: 12, color: '#dc2626', marginTop: 4 },
  summaryCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 6 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: '#64748b' },
  summaryValue: { fontSize: 13, color: '#374151' },
  summaryTotal: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 6, marginTop: 2 },
  summaryTotalLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  summaryTotalValue: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  addItemBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#2563eb', borderRadius: 8 },
  addItemBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  emptyItems: { backgroundColor: '#fff', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  emptyText: { color: '#94a3b8', fontSize: 14 },
  itemCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0', gap: 6 },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  itemName: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  itemSku: { fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' },
  itemActions: { flexDirection: 'row', gap: 8 },
  itemActionBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  itemActionEdit: { fontSize: 12, color: '#374151', fontWeight: '600' },
  itemActionRemove: { fontSize: 12, color: '#dc2626', fontWeight: '600' },
  itemPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemQty: { fontSize: 13, color: '#64748b' },
  itemSubtotal: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  actions: { gap: 10, marginTop: 8, marginBottom: 20 },
  confirmBtn: { height: 48, borderRadius: 10, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  confirmBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  invoiceBtn: { height: 48, borderRadius: 10, backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center' },
  invoiceBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  cancelOrderBtn: { height: 48, borderRadius: 10, backgroundColor: '#fee2e2', borderWidth: 1, borderColor: '#fca5a5', alignItems: 'center', justifyContent: 'center' },
  cancelOrderBtnText: { color: '#dc2626', fontSize: 15, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '90%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 12 },
  editItemName: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 8 },
  cancelWarning: { fontSize: 13, color: '#64748b', marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 12, fontSize: 14, color: '#0f172a' },
  inputTall: { height: 80, paddingTop: 10, textAlignVertical: 'top' },
  selectList: { maxHeight: 160, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 4 },
  selectItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  selectItemActive: { backgroundColor: '#eff6ff' },
  selectItemName: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  selectItemNameActive: { color: '#2563eb' },
  selectItemMeta: { fontSize: 11, color: '#94a3b8' },
  formError: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20, paddingBottom: 8 },
  mCancelBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  mCancelText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  mSaveBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  mSaveBtnDisabled: { opacity: 0.6 },
  mSaveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  mDangerBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#dc2626', alignItems: 'center', justifyContent: 'center' },
  mDangerText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
