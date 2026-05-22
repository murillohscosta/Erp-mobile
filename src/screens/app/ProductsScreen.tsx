import { type JSX, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

import { categoryService, productService, stockMovementService, supplierService } from '@/api/inventoryService';
import type {
  Category,
  Product,
  StockMovementType,
  Supplier,
} from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { friendlyErrorMessage } from '@/utils/errorMessages';

const PAGE_SIZE = 20;

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

type ModalMode = 'create' | 'edit' | 'movement';

export function ProductsScreen(): JSX.Element {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // form fields
  const [fSku, setFSku] = useState('');
  const [fName, setFName] = useState('');
  const [fUnit, setFUnit] = useState('UN');
  const [fCostPrice, setFCostPrice] = useState('0');
  const [fSalePrice, setFSalePrice] = useState('0');
  const [fMinStock, setFMinStock] = useState('0');
  const [fCategoryId, setFCategoryId] = useState('');
  const [fSupplierId, setFSupplierId] = useState('');
  const [fActive, setFActive] = useState(true);

  // movement fields
  const [mType, setMType] = useState<StockMovementType>('ENTRADA');
  const [mQty, setMQty] = useState('1');
  const [mReason, setMReason] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPage = useCallback(async (p: number, q: string, ls: boolean, reset: boolean) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { page: p, size: PAGE_SIZE, active: true };
      if (q) params.search = q;
      if (ls) params.lowStock = true;
      const res = await productService.list(params);
      setProducts((prev) => reset ? res.content : [...prev, ...res.content]);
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
    void categoryService.list({ active: true, size: 200 }).then((r) => setCategories(r.content)).catch(() => {});
    void supplierService.list({ active: true, size: 200 }).then((r) => setSuppliers(r.content)).catch(() => {});
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void fetchPage(0, search, lowStockOnly, true), 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, lowStockOnly, fetchPage]);

  function loadMore() {
    if (!loadingMore && hasMore) void fetchPage(page + 1, search, lowStockOnly, false);
  }

  function openCreate() {
    setFSku(''); setFName(''); setFUnit('UN'); setFCostPrice('0');
    setFSalePrice('0'); setFMinStock('0'); setFCategoryId(''); setFSupplierId('');
    setFormError(null);
    setSelected(null);
    setModalMode('create');
  }

  function openEdit(p: Product) {
    setFSku(p.sku); setFName(p.name); setFUnit(p.unit);
    setFCostPrice(String(p.costPrice)); setFSalePrice(String(p.salePrice));
    setFMinStock(String(p.minimumStock)); setFActive(p.active);
    setFCategoryId(p.category?.id ?? ''); setFSupplierId(p.supplier?.id ?? '');
    setFormError(null);
    setSelected(p);
    setModalMode('edit');
  }

  function openMovement(p: Product) {
    setMType('ENTRADA'); setMQty('1'); setMReason('');
    setFormError(null);
    setSelected(p);
    setModalMode('movement');
  }

  async function saveProduct() {
    if (!fName.trim() || !fSku.trim() || !fUnit.trim()) {
      setFormError('SKU, nome e unidade são obrigatórios.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await productService.create({
          sku: fSku.trim(),
          name: fName.trim(),
          unit: fUnit.trim(),
          costPrice: parseFloat(fCostPrice) || 0,
          salePrice: parseFloat(fSalePrice) || 0,
          minimumStock: parseFloat(fMinStock) || 0,
          categoryId: fCategoryId || undefined,
          supplierId: fSupplierId || undefined,
        });
      } else if (selected) {
        await productService.update(selected.id, {
          sku: fSku.trim(),
          name: fName.trim(),
          unit: fUnit.trim(),
          costPrice: parseFloat(fCostPrice) || 0,
          salePrice: parseFloat(fSalePrice) || 0,
          minimumStock: parseFloat(fMinStock) || 0,
          active: fActive,
          categoryId: fCategoryId || undefined,
          supplierId: fSupplierId || undefined,
        });
      }
      setModalMode(null);
      void fetchPage(0, search, lowStockOnly, true);
    } catch (e) {
      setFormError(friendlyErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function saveMovement() {
    const qty = parseFloat(mQty);
    if (!qty || qty <= 0) { setFormError('Quantidade deve ser maior que zero.'); return; }
    if (!selected) return;
    setSaving(true);
    setFormError(null);
    try {
      await stockMovementService.create({
        productId: selected.id,
        type: mType,
        quantity: qty,
        reason: mReason.trim() || undefined,
      });
      setModalMode(null);
      void fetchPage(0, search, lowStockOnly, true);
    } catch (e) {
      setFormError(friendlyErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(p: Product) {
    Alert.alert('Desativar produto', `Desativar "${p.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desativar', style: 'destructive',
        onPress: async () => {
          try {
            await productService.delete(p.id);
            void fetchPage(0, search, lowStockOnly, true);
          } catch (e) {
            Alert.alert('Erro', friendlyErrorMessage(e));
          }
        },
      },
    ]);
  }

  function renderProduct({ item }: { item: Product }) {
    return (
      <View style={s.card}>
        <View style={s.cardHeader}>
          <Text style={s.sku}>{item.sku}</Text>
          {item.lowStock && <View style={s.lowBadge}><Text style={s.lowBadgeText}>Estoque baixo</Text></View>}
          <View style={[s.statusBadge, { backgroundColor: item.active ? '#dcfce7' : '#f1f5f9' }]}>
            <Text style={[s.statusText, { color: item.active ? '#16a34a' : '#64748b' }]}>
              {item.active ? 'Ativo' : 'Inativo'}
            </Text>
          </View>
        </View>
        <Text style={s.productName}>{item.name}</Text>
        {item.category && <Text style={s.meta}>Categoria: {item.category.name}</Text>}
        {item.supplier && <Text style={s.meta}>Fornecedor: {item.supplier.companyName}</Text>}
        <View style={s.priceRow}>
          <Text style={s.price}>{BRL.format(item.salePrice)}</Text>
          <Text style={[s.stock, item.lowStock && s.stockWarn]}>
            Estoque: {item.currentStock} {item.unit}
          </Text>
        </View>
        <View style={s.actions}>
          {hasPermission('STOCK_MOVE') && item.active && (
            <Pressable style={[s.btn, s.btnBlue]} onPress={() => openMovement(item)}>
              <Text style={s.btnTextLight}>Movimentar</Text>
            </Pressable>
          )}
          {hasPermission('PRODUCT_UPDATE') && (
            <Pressable style={[s.btn, s.btnOutline]} onPress={() => openEdit(item)}>
              <Text style={s.btnTextDark}>Editar</Text>
            </Pressable>
          )}
          {hasPermission('PRODUCT_DELETE') && item.active && (
            <Pressable style={[s.btn, s.btnDanger]} onPress={() => confirmDelete(item)}>
              <Text style={s.btnTextLight}>Desativar</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const movementTypes: { value: StockMovementType; label: string }[] = [
    { value: 'ENTRADA', label: 'Entrada' },
    { value: 'SAIDA', label: 'Saída' },
    { value: 'AJUSTE', label: 'Ajuste' },
  ];

  return (
    <SafeAreaView style={s.safe}>
      {/* Filtros */}
      <View style={s.toolbar}>
        <TextInput
          style={s.search}
          placeholder="Buscar por nome ou SKU..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        <Pressable
          style={[s.filterBtn, lowStockOnly && s.filterBtnActive]}
          onPress={() => setLowStockOnly((v) => !v)}
        >
          <Text style={[s.filterBtnText, lowStockOnly && s.filterBtnTextActive]}>Estoque baixo</Text>
        </Pressable>
        {hasPermission('PRODUCT_CREATE') && (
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
          <Pressable onPress={() => void fetchPage(0, search, lowStockOnly, true)}>
            <Text style={s.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          renderItem={renderProduct}
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>Nenhum produto encontrado.</Text>}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color="#2563eb" style={{ margin: 16 }} /> : null}
        />
      )}

      {/* Modal produto */}
      <Modal visible={modalMode === 'create' || modalMode === 'edit'} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>{modalMode === 'create' ? 'Novo Produto' : 'Editar Produto'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.label}>SKU *</Text>
              <TextInput style={[s.input, modalMode === 'edit' && s.inputDisabled]}
                value={fSku} onChangeText={setFSku} editable={modalMode === 'create'}
                autoCapitalize="characters" placeholder="ELET-001" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Nome *</Text>
              <TextInput style={s.input} value={fName} onChangeText={setFName}
                placeholder="Nome do produto" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Unidade *</Text>
              <TextInput style={s.input} value={fUnit} onChangeText={setFUnit}
                placeholder="UN, KG, L..." placeholderTextColor="#94a3b8" />

              <View style={s.row}>
                <View style={s.half}>
                  <Text style={s.label}>Preço Custo</Text>
                  <TextInput style={s.input} value={fCostPrice} onChangeText={setFCostPrice}
                    keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#94a3b8" />
                </View>
                <View style={s.half}>
                  <Text style={s.label}>Preço Venda *</Text>
                  <TextInput style={s.input} value={fSalePrice} onChangeText={setFSalePrice}
                    keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#94a3b8" />
                </View>
              </View>

              <Text style={s.label}>Estoque Mínimo</Text>
              <TextInput style={s.input} value={fMinStock} onChangeText={setFMinStock}
                keyboardType="decimal-pad" placeholder="0" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Categoria</Text>
              <View style={s.pickerBox}>
                <Pressable style={[s.pickerOpt, !fCategoryId && s.pickerOptActive]}
                  onPress={() => setFCategoryId('')}>
                  <Text style={[s.pickerOptText, !fCategoryId && s.pickerOptTextActive]}>Sem categoria</Text>
                </Pressable>
                {categories.map((c) => (
                  <Pressable key={c.id} style={[s.pickerOpt, fCategoryId === c.id && s.pickerOptActive]}
                    onPress={() => setFCategoryId(c.id)}>
                    <Text style={[s.pickerOptText, fCategoryId === c.id && s.pickerOptTextActive]}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.label}>Fornecedor</Text>
              <View style={s.pickerBox}>
                <Pressable style={[s.pickerOpt, !fSupplierId && s.pickerOptActive]}
                  onPress={() => setFSupplierId('')}>
                  <Text style={[s.pickerOptText, !fSupplierId && s.pickerOptTextActive]}>Sem fornecedor</Text>
                </Pressable>
                {suppliers.map((sup) => (
                  <Pressable key={sup.id} style={[s.pickerOpt, fSupplierId === sup.id && s.pickerOptActive]}
                    onPress={() => setFSupplierId(sup.id)}>
                    <Text style={[s.pickerOptText, fSupplierId === sup.id && s.pickerOptTextActive]}>{sup.companyName}</Text>
                  </Pressable>
                ))}
              </View>

              {modalMode === 'edit' && (
                <Pressable style={[s.toggle, fActive && s.toggleActive]} onPress={() => setFActive((v) => !v)}>
                  <Text style={[s.toggleText, fActive && s.toggleTextActive]}>
                    {fActive ? 'Ativo' : 'Inativo'}
                  </Text>
                </Pressable>
              )}

              {formError && <Text style={s.formError}>{formError}</Text>}

              <View style={s.modalActions}>
                <Pressable style={s.cancelBtn} onPress={() => setModalMode(null)}>
                  <Text style={s.cancelText}>Cancelar</Text>
                </Pressable>
                <Pressable style={[s.saveBtn, saving && s.saveBtnDisabled]}
                  onPress={() => void saveProduct()} disabled={saving}>
                  <Text style={s.saveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal movimentação */}
      <Modal visible={modalMode === 'movement'} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>Movimentar Estoque</Text>
            {selected && (
              <View style={s.stockInfo}>
                <Text style={s.stockInfoText}>
                  {selected.name} · Estoque atual: <Text style={s.stockInfoBold}>{selected.currentStock} {selected.unit}</Text>
                </Text>
              </View>
            )}

            <Text style={s.label}>Tipo *</Text>
            <View style={s.segmented}>
              {movementTypes.map((t) => (
                <Pressable key={t.value} style={[s.segment, mType === t.value && s.segmentActive]}
                  onPress={() => setMType(t.value)}>
                  <Text style={[s.segmentText, mType === t.value && s.segmentTextActive]}>{t.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={s.label}>Quantidade *</Text>
            <TextInput style={s.input} value={mQty} onChangeText={setMQty}
              keyboardType="decimal-pad" placeholder="0.000" placeholderTextColor="#94a3b8" />

            <Text style={s.label}>Motivo</Text>
            <TextInput style={s.input} value={mReason} onChangeText={setMReason}
              placeholder="Ex: Compra NF 1234" placeholderTextColor="#94a3b8" />

            {formError && <Text style={s.formError}>{formError}</Text>}

            <View style={s.modalActions}>
              <Pressable style={s.cancelBtn} onPress={() => setModalMode(null)}>
                <Text style={s.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable style={[s.saveBtn, saving && s.saveBtnDisabled]}
                onPress={() => void saveMovement()} disabled={saving}>
                <Text style={s.saveText}>{saving ? 'Registrando...' : 'Registrar'}</Text>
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
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  search: { flex: 1, height: 38, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 10, fontSize: 14, color: '#0f172a' },
  filterBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  filterBtnActive: { backgroundColor: '#fef3c7', borderColor: '#fbbf24' },
  filterBtnText: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  filterBtnTextActive: { color: '#d97706' },
  addBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#2563eb', borderRadius: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  list: { padding: 12, gap: 10 },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 40, fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sku: { fontSize: 11, fontWeight: '700', color: '#475569', fontFamily: 'monospace' },
  lowBadge: { backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  lowBadgeText: { fontSize: 10, fontWeight: '700', color: '#d97706' },
  statusBadge: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: '700' },
  productName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748b' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  price: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  stock: { fontSize: 13, color: '#475569' },
  stockWarn: { color: '#d97706', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  btn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  btnBlue: { backgroundColor: '#2563eb' },
  btnOutline: { borderWidth: 1, borderColor: '#e2e8f0' },
  btnDanger: { backgroundColor: '#fee2e2' },
  btnTextLight: { color: '#fff', fontSize: 12, fontWeight: '700' },
  btnTextDark: { color: '#374151', fontSize: 12, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '90%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 12, fontSize: 14, color: '#0f172a' },
  inputDisabled: { backgroundColor: '#f8fafc', color: '#64748b' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  pickerBox: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  pickerOpt: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  pickerOptActive: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  pickerOptText: { fontSize: 13, color: '#64748b' },
  pickerOptTextActive: { color: '#1e40af', fontWeight: '700' },
  toggle: { marginTop: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  toggleActive: { backgroundColor: '#dcfce7', borderColor: '#16a34a' },
  toggleText: { fontSize: 14, color: '#64748b', fontWeight: '600' },
  toggleTextActive: { color: '#16a34a' },
  stockInfo: { backgroundColor: '#f1f5f9', borderRadius: 8, padding: 12, marginBottom: 4 },
  stockInfoText: { fontSize: 13, color: '#475569' },
  stockInfoBold: { fontWeight: '700', color: '#0f172a' },
  segmented: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  segmentActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  segmentTextActive: { color: '#fff' },
  formError: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20, paddingBottom: 8 },
  cancelBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  saveBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
