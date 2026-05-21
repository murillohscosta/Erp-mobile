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

import { customerService } from '@/api/inventoryService';
import type { Customer, DocumentType } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { friendlyErrorMessage } from '@/utils/errorMessages';

const PAGE_SIZE = 20;

export function CustomersScreen(): JSX.Element {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fName, setFName] = useState('');
  const [fDocType, setFDocType] = useState<DocumentType>('CPF');
  const [fDoc, setFDoc] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fActive, setFActive] = useState(true);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPage = useCallback(async (p: number, q: string, reset: boolean) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { page: p, size: PAGE_SIZE };
      if (q) params.search = q;
      const res = await customerService.list(params);
      setCustomers((prev) => reset ? res.content : [...prev, ...res.content]);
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
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void fetchPage(0, search, true), 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, fetchPage]);

  function loadMore() {
    if (!loadingMore && hasMore) void fetchPage(page + 1, search, false);
  }

  function openCreate() {
    setFName(''); setFDocType('CPF'); setFDoc(''); setFEmail(''); setFPhone(''); setFActive(true);
    setFormError(null);
    setSelected(null);
    setModalOpen(true);
  }

  function openEdit(c: Customer) {
    setFName(c.name); setFDocType(c.documentType); setFDoc(c.document);
    setFEmail(c.email ?? ''); setFPhone(c.phone ?? ''); setFActive(c.active);
    setFormError(null);
    setSelected(c);
    setModalOpen(true);
  }

  async function saveCustomer() {
    if (!fName.trim() || !fDoc.trim()) {
      setFormError('Nome e documento são obrigatórios.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (!selected) {
        await customerService.create({
          name: fName.trim(),
          documentType: fDocType,
          document: fDoc.trim(),
          email: fEmail.trim() || undefined,
          phone: fPhone.trim() || undefined,
        });
      } else {
        await customerService.update(selected.id, {
          name: fName.trim(),
          documentType: fDocType,
          document: fDoc.trim(),
          email: fEmail.trim() || undefined,
          phone: fPhone.trim() || undefined,
          active: fActive,
        });
      }
      setModalOpen(false);
      void fetchPage(0, search, true);
    } catch (e) {
      setFormError(friendlyErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(c: Customer) {
    Alert.alert('Desativar cliente', `Desativar "${c.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desativar', style: 'destructive',
        onPress: async () => {
          try {
            await customerService.delete(c.id);
            void fetchPage(0, search, true);
          } catch (e) {
            Alert.alert('Erro', friendlyErrorMessage(e));
          }
        },
      },
    ]);
  }

  function renderCustomer({ item }: { item: Customer }) {
    return (
      <View style={s.card}>
        <View style={s.cardHeader}>
          <Text style={s.name}>{item.name}</Text>
          <View style={[s.badge, { backgroundColor: item.active ? '#dcfce7' : '#f1f5f9' }]}>
            <Text style={[s.badgeText, { color: item.active ? '#16a34a' : '#64748b' }]}>
              {item.active ? 'Ativo' : 'Inativo'}
            </Text>
          </View>
        </View>
        <Text style={s.doc}>{item.documentType}: {item.document}</Text>
        {item.email && <Text style={s.meta}>{item.email}</Text>}
        {item.phone && <Text style={s.meta}>{item.phone}</Text>}
        <View style={s.actions}>
          {hasPermission('CUSTOMER_UPDATE') && (
            <Pressable style={[s.btn, s.btnOutline]} onPress={() => openEdit(item)}>
              <Text style={s.btnTextDark}>Editar</Text>
            </Pressable>
          )}
          {hasPermission('CUSTOMER_DELETE') && item.active && (
            <Pressable style={[s.btn, s.btnDanger]} onPress={() => confirmDelete(item)}>
              <Text style={s.btnTextRed}>Desativar</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.toolbar}>
        <TextInput
          style={s.search}
          placeholder="Buscar por nome ou documento..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {hasPermission('CUSTOMER_CREATE') && (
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
          <Pressable onPress={() => void fetchPage(0, search, true)}>
            <Text style={s.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(c) => c.id}
          renderItem={renderCustomer}
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>Nenhum cliente encontrado.</Text>}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color="#2563eb" style={{ margin: 16 }} /> : null}
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>{selected ? 'Editar Cliente' : 'Novo Cliente'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.label}>Nome *</Text>
              <TextInput style={s.input} value={fName} onChangeText={setFName}
                placeholder="Nome completo / razão social" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Tipo de Documento *</Text>
              <View style={s.segmented}>
                {(['CPF', 'CNPJ'] as DocumentType[]).map((t) => (
                  <Pressable key={t} style={[s.segment, fDocType === t && s.segmentActive]}
                    onPress={() => setFDocType(t)}>
                    <Text style={[s.segmentText, fDocType === t && s.segmentTextActive]}>{t}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.label}>Documento *</Text>
              <TextInput style={s.input} value={fDoc} onChangeText={setFDoc}
                placeholder={fDocType === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'}
                placeholderTextColor="#94a3b8" keyboardType="numeric" />

              <Text style={s.label}>E-mail</Text>
              <TextInput style={s.input} value={fEmail} onChangeText={setFEmail}
                placeholder="email@exemplo.com" placeholderTextColor="#94a3b8"
                keyboardType="email-address" autoCapitalize="none" />

              <Text style={s.label}>Telefone</Text>
              <TextInput style={s.input} value={fPhone} onChangeText={setFPhone}
                placeholder="(00) 00000-0000" placeholderTextColor="#94a3b8"
                keyboardType="phone-pad" />

              {selected && (
                <Pressable style={[s.toggle, fActive && s.toggleActive]}
                  onPress={() => setFActive((v) => !v)}>
                  <Text style={[s.toggleText, fActive && s.toggleTextActive]}>
                    {fActive ? 'Ativo' : 'Inativo'}
                  </Text>
                </Pressable>
              )}

              {formError && <Text style={s.formError}>{formError}</Text>}

              <View style={s.modalActions}>
                <Pressable style={s.cancelBtn} onPress={() => setModalOpen(false)}>
                  <Text style={s.cancelText}>Cancelar</Text>
                </Pressable>
                <Pressable style={[s.saveBtn, saving && s.saveBtnDisabled]}
                  onPress={() => void saveCustomer()} disabled={saving}>
                  <Text style={s.saveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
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
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  search: { flex: 1, height: 38, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 10, fontSize: 14, color: '#0f172a' },
  addBtn: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#2563eb', borderRadius: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  list: { padding: 12, gap: 10 },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 40, fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  doc: { fontSize: 13, color: '#475569', fontWeight: '600' },
  meta: { fontSize: 12, color: '#64748b' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  btn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  btnOutline: { borderWidth: 1, borderColor: '#e2e8f0' },
  btnDanger: { backgroundColor: '#fee2e2' },
  btnTextDark: { color: '#374151', fontSize: 12, fontWeight: '600' },
  btnTextRed: { color: '#dc2626', fontSize: 12, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '85%' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 12, fontSize: 14, color: '#0f172a' },
  segmented: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  segmentActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  segmentTextActive: { color: '#fff' },
  toggle: { marginTop: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  toggleActive: { backgroundColor: '#dcfce7', borderColor: '#16a34a' },
  toggleText: { fontSize: 14, color: '#64748b', fontWeight: '600' },
  toggleTextActive: { color: '#16a34a' },
  formError: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20, paddingBottom: 8 },
  cancelBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  saveBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
