import { type JSX, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { categoryService } from '@/api/inventoryService';
import type { Category } from '@/types/api';
import { useAuthStore } from '@/stores/authStore';
import { friendlyErrorMessage } from '@/utils/errorMessages';

const PAGE_SIZE = 50;

export function CategoriesScreen(): JSX.Element {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fName, setFName] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fActive, setFActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await categoryService.list({ size: PAGE_SIZE });
      setCategories(res.content);
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function openCreate() {
    setFName(''); setFDesc(''); setFActive(true);
    setFormError(null); setSelected(null); setModalOpen(true);
  }

  function openEdit(c: Category) {
    setFName(c.name); setFDesc(c.description ?? ''); setFActive(c.active);
    setFormError(null); setSelected(c); setModalOpen(true);
  }

  async function save() {
    if (!fName.trim()) { setFormError('Nome é obrigatório.'); return; }
    setSaving(true); setFormError(null);
    try {
      if (!selected) {
        await categoryService.create({ name: fName.trim(), description: fDesc.trim() || undefined });
      } else {
        await categoryService.update(selected.id, {
          name: fName.trim(), description: fDesc.trim() || undefined, active: fActive,
        });
      }
      setModalOpen(false);
      void load();
    } catch (e) {
      setFormError(friendlyErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(c: Category) {
    Alert.alert('Desativar categoria', `Desativar "${c.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desativar', style: 'destructive',
        onPress: async () => {
          try { await categoryService.delete(c.id); void load(); }
          catch (e) { Alert.alert('Erro', friendlyErrorMessage(e)); }
        },
      },
    ]);
  }

  function renderCategory({ item }: { item: Category }) {
    return (
      <View style={s.card}>
        <View style={s.row}>
          <Text style={s.name}>{item.name}</Text>
          <View style={[s.badge, { backgroundColor: item.active ? '#dcfce7' : '#f1f5f9' }]}>
            <Text style={[s.badgeText, { color: item.active ? '#16a34a' : '#64748b' }]}>
              {item.active ? 'Ativa' : 'Inativa'}
            </Text>
          </View>
        </View>
        {item.description && <Text style={s.desc}>{item.description}</Text>}
        <View style={s.actions}>
          {hasPermission('CATEGORY_UPDATE') && (
            <Pressable style={[s.btn, s.btnOutline]} onPress={() => openEdit(item)}>
              <Text style={s.btnTextDark}>Editar</Text>
            </Pressable>
          )}
          {hasPermission('CATEGORY_DELETE') && item.active && (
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
      {hasPermission('CATEGORY_CREATE') && (
        <View style={s.toolbar}>
          <Pressable style={s.addBtn} onPress={openCreate}>
            <Text style={s.addBtnText}>+ Nova Categoria</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color="#2563eb" /></View>
      ) : error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable onPress={load}><Text style={s.retryText}>Tentar novamente</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(c) => c.id}
          renderItem={renderCategory}
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>Nenhuma categoria encontrada.</Text>}
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetTitle}>{selected ? 'Editar Categoria' : 'Nova Categoria'}</Text>

            <Text style={s.label}>Nome *</Text>
            <TextInput style={s.input} value={fName} onChangeText={setFName}
              placeholder="Ex: Eletrônicos" placeholderTextColor="#94a3b8" />

            <Text style={s.label}>Descrição</Text>
            <TextInput style={[s.input, s.inputTall]} value={fDesc} onChangeText={setFDesc}
              placeholder="Descrição opcional" placeholderTextColor="#94a3b8" multiline numberOfLines={2} />

            {selected && (
              <Pressable style={[s.toggle, fActive && s.toggleActive]} onPress={() => setFActive((v) => !v)}>
                <Text style={[s.toggleText, fActive && s.toggleTextActive]}>
                  {fActive ? 'Ativa' : 'Inativa'}
                </Text>
              </Pressable>
            )}

            {formError && <Text style={s.formError}>{formError}</Text>}

            <View style={s.modalActions}>
              <Pressable style={s.cancelBtn} onPress={() => setModalOpen(false)}>
                <Text style={s.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable style={[s.saveBtn, saving && s.saveBtnDisabled]}
                onPress={() => void save()} disabled={saving}>
                <Text style={s.saveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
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
  toolbar: { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  addBtn: { paddingVertical: 10, backgroundColor: '#2563eb', borderRadius: 8, alignItems: 'center' },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { color: '#dc2626', fontSize: 14, textAlign: 'center' },
  retryText: { color: '#2563eb', fontSize: 14, fontWeight: '600' },
  list: { padding: 12, gap: 10 },
  empty: { textAlign: 'center', color: '#64748b', paddingVertical: 40, fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  desc: { fontSize: 13, color: '#64748b' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  btnOutline: { borderWidth: 1, borderColor: '#e2e8f0' },
  btnDanger: { backgroundColor: '#fee2e2' },
  btnTextDark: { color: '#374151', fontSize: 12, fontWeight: '600' },
  btnTextRed: { color: '#dc2626', fontSize: 12, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4, marginTop: 10 },
  input: { height: 42, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 12, fontSize: 14, color: '#0f172a' },
  inputTall: { height: 72, paddingTop: 10, textAlignVertical: 'top' },
  toggle: { marginTop: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  toggleActive: { backgroundColor: '#dcfce7', borderColor: '#16a34a' },
  toggleText: { fontSize: 14, color: '#64748b', fontWeight: '600' },
  toggleTextActive: { color: '#16a34a' },
  formError: { color: '#dc2626', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelBtn: { flex: 1, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  saveBtn: { flex: 1, height: 44, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
