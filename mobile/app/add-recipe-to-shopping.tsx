import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput, Modal, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface ResolvedItem {
  productId: string | null;
  productName: string;
  quantity: number;
  unit: string;
  notes?: string;
  status: 'ready' | 'create';
  supplierStranded?: boolean;
}

const COMMON_UNITS = ['g', 'kg', 'ml', 'l', 'unit', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];
const CATEGORIES = ['Vegetables', 'Meat', 'Dairy', 'Grains', 'Spices', 'Other'];

export default function AddRecipeToShoppingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recipeId = String(params.recipeId ?? params.id ?? '');

  const [loading, setLoading] = useState(true);
  const [recipe, setRecipe] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [lists, setLists] = useState<any[]>([]);
  const [items, setItems] = useState<ResolvedItem[]>([]);

  const [listChoice, setListChoice] = useState<'new' | 'existing'>('new');
  const [newListName, setNewListName] = useState('');
  const [existingListId, setExistingListId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const [createModalIndex, setCreateModalIndex] = useState<number | null>(null);
  const [createName, setCreateName] = useState('');
  const [createCategory, setCreateCategory] = useState('Other');
  const [createUnit, setCreateUnit] = useState('g');
  const [needNewSupplier, setNeedNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');

  useEffect(() => {
    loadData();
  }, [recipeId]);

  const loadData = async () => {
    if (!recipeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [recipeData, prods, sups, shopLists] = await Promise.all([
        backendService.getRecipe(recipeId),
        backendService.getIngredients(),
        backendService.getSuppliers(),
        backendService.getShoppingLists(),
      ]);

      if (!recipeData) {
        Alert.alert('Error', 'Recipe not found');
        router.back();
        return;
      }

      setRecipe(recipeData);
      setProducts(Array.isArray(prods) ? prods : []);
      setSuppliers(Array.isArray(sups) ? sups : []);
      setLists(Array.isArray(shopLists) ? shopLists : []);

      const ingredients = recipeData.ingredients ?? [];
      const productById = new Map(
        (Array.isArray(prods) ? prods : []).map((p: any) => [String(p.id ?? p.pk), p])
      );

      const resolved: ResolvedItem[] = ingredients.map((ing: any) => {
        const pid = String(ing.productId ?? ing.product_id ?? '');
        const prod = pid ? productById.get(pid) : null;
        const qty = typeof ing.quantity === 'number' ? ing.quantity : parseFloat(ing.quantity) || 0;
        const unit = ing.unit || 'unit';
        const notes = ing.notes ?? undefined;

        if (prod) {
          return {
            productId: String(prod.id ?? prod.pk),
            productName: prod.name || 'Unknown',
            quantity: qty,
            unit,
            notes,
            status: 'ready' as const,
            supplierStranded: !prod.supplier,
          };
        }
        return {
          productId: null,
          productName: pid ? `Unknown ingredient (${pid})` : 'New ingredient',
          quantity: qty,
          unit,
          notes,
          status: 'create' as const,
        };
      });

      setItems(resolved);
      if (ingredients.length > 0 && !newListName) {
        setNewListName(`${recipeData.name ?? 'Recipe'} - Shopping`);
      }
    } catch (e: any) {
      console.error('Load error:', e);
      Alert.alert('Error', e.message || 'Failed to load data');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = (index: number) => {
    const item = items[index];
    setCreateModalIndex(index);
    setCreateName(item.productName.replace(/^Unknown ingredient \([^)]+\)$/i, '').trim() || '');
    setCreateCategory('Other');
    setCreateUnit(item.unit || 'g');
    setNeedNewSupplier(false);
    setNewSupplierName('');
  };

  const handleCreateIngredient = async () => {
    if (!createName.trim()) {
      Alert.alert('Validation', 'Ingredient name is required');
      return;
    }
    const idx = createModalIndex;
    if (idx === null) return;
    try {
      if (needNewSupplier && newSupplierName.trim()) {
        await backendService.createSupplierSimple({ name: newSupplierName.trim() });
        const updated = await backendService.getSuppliers();
        setSuppliers(Array.isArray(updated) ? updated : []);
      }
      const created = await backendService.createProductSimple({
        name: createName.trim(),
        category: createCategory,
        unit: createUnit,
      });
      const updatedProds = await backendService.getIngredients();
      setProducts(Array.isArray(updatedProds) ? updatedProds : []);

      const next = [...items];
      next[idx] = {
        productId: created.id,
        productName: createName.trim(),
        quantity: next[idx].quantity,
        unit: createUnit,
        notes: next[idx].notes,
        status: 'ready',
        supplierStranded: true,
      };
      setItems(next);
      setCreateModalIndex(null);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create ingredient');
    }
  };

  const allResolved = items.every((i) => i.status === 'ready');
  const canSubmit = allResolved && items.length > 0 &&
    ((listChoice === 'new' && newListName.trim()) || (listChoice === 'existing' && existingListId));

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      let listId = existingListId;
      if (listChoice === 'new') {
        const created = await backendService.createShoppingList({
          name: newListName.trim(),
        } as any);
        listId = String(created.id ?? created.pk ?? created);
      }
      if (!listId) throw new Error('No shopping list selected');
      for (const item of items) {
        if (!item.productId) continue;
        await backendService.addShoppingListItem(listId, {
          productId: item.productId,
          quantity: item.quantity,
          unit: item.unit,
          notes: item.notes ?? null,
        });
      }
      Alert.alert('Done', 'Ingredients added to shopping list', [
        { text: 'OK', onPress: () => router.replace({ pathname: '/shopping-list-detail', params: { id: listId } }) },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to add items');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading recipe...</Text>
      </View>
    );
  }

  if (!recipe) return null;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Add to Shopping List</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.recipeName}>{recipe.name}</Text>
        <Text style={styles.helpText}>
          {items.filter((i) => i.status === 'create').length > 0
            ? 'Some ingredients are not in your catalog. Create them below, then add all to a shopping list.'
            : 'All ingredients are ready. Choose a list and add them.'}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients ({items.length})</Text>
          {items.map((item, index) => (
            <View key={index} style={[styles.itemCard, item.status === 'create' && styles.itemCardNeedsCreate]}>
              <View style={styles.itemInfo}>
                <View style={styles.itemNameRow}>
                  <Text style={styles.itemName}>{item.productName}</Text>
                  {item.supplierStranded && (
                    <View style={styles.strandedBadge} accessibilityLabel="Supplier stranded">
                      <Ionicons name="help-circle" size={18} color={COLORS.textMuted} />
                    </View>
                  )}
                </View>
                <Text style={styles.itemQty}>
                  {item.quantity} {item.unit}
                  {item.notes ? ` (${item.notes})` : ''}
                </Text>
              </View>
              {item.status === 'ready' ? (
                <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
              ) : (
                <Pressable style={styles.createBtn} onPress={() => openCreateModal(index)}>
                  <Text style={styles.createBtnText}>Create</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Shopping List</Text>
          <View style={styles.listChoiceRow}>
            <Pressable
              style={[styles.choiceBtn, listChoice === 'new' && styles.choiceBtnActive]}
              onPress={() => setListChoice('new')}
            >
              <Text style={[styles.choiceText, listChoice === 'new' && styles.choiceTextActive]}>New list</Text>
            </Pressable>
            <Pressable
              style={[styles.choiceBtn, listChoice === 'existing' && styles.choiceBtnActive]}
              onPress={() => setListChoice('existing')}
            >
              <Text style={[styles.choiceText, listChoice === 'existing' && styles.choiceTextActive]}>Existing</Text>
            </Pressable>
          </View>
          {listChoice === 'new' && (
            <TextInput
              style={styles.input}
              placeholder="List name"
              placeholderTextColor={COLORS.textMuted}
              value={newListName}
              onChangeText={setNewListName}
            />
          )}
          {listChoice === 'existing' && lists.length > 0 && (
            <View style={styles.listPicker}>
              {lists.map((l) => (
                <Pressable
                  key={l.id}
                  style={[styles.listOption, existingListId === l.id && styles.listOptionActive]}
                  onPress={() => setExistingListId(String(l.id))}
                >
                  <Text style={[styles.listOptionText, existingListId === l.id && styles.listOptionTextActive]}>
                    {l.name}
                  </Text>
                  <Ionicons
                    name={existingListId === l.id ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={existingListId === l.id ? COLORS.primary : COLORS.textMuted}
                  />
                </Pressable>
              ))}
            </View>
          )}
          {listChoice === 'existing' && lists.length === 0 && (
            <Text style={styles.muted}>No shopping lists yet. Create a new one.</Text>
          )}
        </View>

        <Pressable
          style={[styles.submitBtn, (!canSubmit || submitting) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit || submitting}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.background} size="small" />
          ) : (
            <Text style={styles.submitBtnText}>Add to Shopping List</Text>
          )}
        </Pressable>
      </ScrollView>

      <Modal visible={createModalIndex !== null} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setCreateModalIndex(null)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Create Ingredient</Text>
            <TextInput
              style={styles.input}
              placeholder="Name *"
              placeholderTextColor={COLORS.textMuted}
              value={createName}
              onChangeText={setCreateName}
            />
            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryRow}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  style={[styles.categoryBtn, createCategory === c && styles.categoryBtnActive]}
                  onPress={() => setCreateCategory(c)}
                >
                  <Text style={[styles.categoryBtnText, createCategory === c && styles.categoryBtnTextActive]}>
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Unit</Text>
            <View style={styles.unitRow}>
              {COMMON_UNITS.map((u) => (
                <Pressable
                  key={u}
                  style={[styles.unitBtn, createUnit === u && styles.unitBtnActive]}
                  onPress={() => setCreateUnit(u)}
                >
                  <Text style={[styles.unitBtnText, createUnit === u && styles.unitBtnTextActive]}>{u}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              style={styles.checkRow}
              onPress={() => setNeedNewSupplier(!needNewSupplier)}
            >
              <Ionicons
                name={needNewSupplier ? 'checkbox' : 'square-outline'}
                size={24}
                color={COLORS.primary}
              />
              <Text style={styles.checkLabel}>Create new supplier too</Text>
            </Pressable>
            {needNewSupplier && (
              <TextInput
                style={styles.input}
                placeholder="Supplier name"
                placeholderTextColor={COLORS.textMuted}
                value={newSupplierName}
                onChangeText={setNewSupplierName}
              />
            )}
            <View style={styles.modalFooter}>
              <Pressable style={styles.modalBtnSecondary} onPress={() => setCreateModalIndex(null)}>
                <Text style={styles.modalBtnTextSecondary}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalBtnPrimary} onPress={handleCreateIngredient}>
                <Text style={styles.modalBtnTextPrimary}>Create</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 16, color: COLORS.textSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.foreground },
  content: { flex: 1 },
  contentContainer: { padding: 24, paddingBottom: 80, gap: 20 },
  recipeName: { fontSize: 22, fontWeight: '700', color: COLORS.foreground },
  helpText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.foreground },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemCardNeedsCreate: { borderColor: COLORS.accent, borderStyle: 'dashed' },
  itemInfo: { flex: 1 },
  itemNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { fontSize: 16, fontWeight: '600', color: COLORS.foreground },
  strandedBadge: { opacity: 0.9 },
  itemQty: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  createBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  createBtnText: { color: COLORS.background, fontSize: 14, fontWeight: '600' },
  listChoiceRow: { flexDirection: 'row', gap: 12 },
  choiceBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  choiceBtnActive: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  choiceText: { fontSize: 16, color: COLORS.textSecondary },
  choiceTextActive: { color: COLORS.primary, fontWeight: '600' },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  listPicker: { gap: 8 },
  listOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundLight,
  },
  listOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' },
  listOptionText: { fontSize: 16, color: COLORS.foreground },
  listOptionTextActive: { fontWeight: '600', color: COLORS.primary },
  muted: { fontSize: 14, color: COLORS.textMuted, fontStyle: 'italic' },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: COLORS.background, fontSize: 18, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    gap: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.foreground },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  categoryBtnText: { fontSize: 14, color: COLORS.textSecondary },
  categoryBtnTextActive: { color: COLORS.background },
  unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  unitBtnText: { fontSize: 14, color: COLORS.textSecondary },
  unitBtnTextActive: { color: COLORS.background },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkLabel: { fontSize: 16, color: COLORS.foreground },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 8 },
  modalBtnSecondary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalBtnTextSecondary: { fontSize: 16, fontWeight: '600', color: COLORS.foreground },
  modalBtnPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  modalBtnTextPrimary: { fontSize: 16, fontWeight: '600', color: COLORS.background },
});
