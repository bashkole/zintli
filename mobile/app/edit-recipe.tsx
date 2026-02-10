import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';

interface RecipeIngredient {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  notes?: string;
  supplierStranded?: boolean;
}

export default function EditRecipeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recipeId = String(params.id ?? '');
  
  const [recipeName, setRecipeName] = useState('');
  const [description, setDescription] = useState('');
  const [yieldQuantity, setYieldQuantity] = useState('');
  const [yieldUnit, setYieldUnit] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [version, setVersion] = useState(1);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [instructions, setInstructions] = useState<string[]>([]);

  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [availableIngredients, setAvailableIngredients] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [newIngQty, setNewIngQty] = useState('');
  const [newIngUnit, setNewIngUnit] = useState('g');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [needNewSupplier, setNeedNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>([]);

  const commonUnits = ['g', 'kg', 'ml', 'l', 'unit', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];

  useEffect(() => {
    loadRecipe();
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [ingList, supList] = await Promise.all([
          backendService.getIngredients(),
          backendService.getSuppliers(),
        ]);
        setAvailableIngredients(Array.isArray(ingList) ? ingList : []);
        setSuppliers(Array.isArray(supList) ? supList : []);
      } catch {
        setAvailableIngredients([]);
        setSuppliers([]);
      }
    };
    load();
  }, []);

  const filteredIngredients = ingredientSearch.trim()
    ? availableIngredients.filter((p: any) =>
        (p.name || '').toLowerCase().includes(ingredientSearch.toLowerCase())
      )
    : availableIngredients;

  const loadRecipe = async () => {
    const recipe = await backendService.getRecipe(recipeId);
    
    if (recipe) {
      setRecipeName(recipe.name);
      setDescription(recipe.description || '');
      const qty = recipe.yield?.quantity ?? recipe.servings ?? 1;
      const unit = recipe.yield?.unit ?? 'servings';
      setYieldQuantity(String(qty));
      setYieldUnit(unit);
      setPrepTime((recipe.prep_time ?? recipe.prepTime)?.toString() || '');
      setCookTime((recipe.cook_time ?? recipe.cookTime)?.toString() || '');
      setVersion(recipe.version ?? 1);
      const ings = recipe.ingredients ?? [];
      const products = await backendService.getIngredients();
      const productById = Object.fromEntries(
        (Array.isArray(products) ? products : []).map((p: any) => [String(p.id ?? p.pk), p])
      );
      setIngredients(ings.map((i: any) => {
        const pid = String(i.productId ?? i.product_id ?? '');
        const p = productById[pid];
        return {
          productId: pid,
          productName: p?.name ?? 'Unknown',
          quantity: i.quantity ?? 1,
          unit: i.unit ?? 'unit',
          notes: i.notes,
          supplierStranded: p ? !p.supplier : false,
        };
      }));
      setInstructions(Array.isArray(recipe.instructions) ? recipe.instructions : []);
    }
  };

  const handleAddIngredient = () => {
    setShowIngredientModal(true);
    setSelectedProduct(null);
    setNewIngQty('');
    setNewIngUnit('g');
    setIngredientSearch('');
    setNeedNewSupplier(false);
    setNewSupplierName('');
  };

  const confirmAddIngredient = async () => {
    if (!newIngQty.trim()) {
      Alert.alert('Validation', 'Enter quantity');
      return;
    }
    const qty = parseFloat(newIngQty);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Validation', 'Enter a valid quantity');
      return;
    }
    const unit = (newIngUnit || 'g').toLowerCase();

    if (selectedProduct) {
      setIngredients([
        ...ingredients,
        {
          productId: String(selectedProduct.id ?? selectedProduct.pk),
          productName: selectedProduct.name || 'Unknown',
          quantity: qty,
          unit: unit || (selectedProduct.preferred_unit || selectedProduct.unit || 'g').toLowerCase(),
        },
      ]);
      setShowIngredientModal(false);
      return;
    }

    const newName = ingredientSearch.trim();
    if (!newName) {
      Alert.alert('Validation', 'Select an ingredient from the list or type a name to create new');
      return;
    }

    try {
      if (needNewSupplier && newSupplierName.trim()) {
        await backendService.createSupplierSimple({ name: newSupplierName.trim() });
        const updated = await backendService.getSuppliers();
        setSuppliers(Array.isArray(updated) ? updated : []);
      }
      const created = await backendService.createProductSimple({
        name: newName,
        category: 'Other',
        unit,
      });
      setIngredients([
        ...ingredients,
        {
          productId: created.id,
          productName: newName,
          quantity: qty,
          unit,
          supplierStranded: true,
        },
      ]);
      setAvailableIngredients((prev) => [...prev, { id: created.id, name: newName, unit }]);
      setShowIngredientModal(false);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create ingredient');
    }
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setInstructions([...instructions, '']);
  };

  const updateStep = (index: number, value: string) => {
    const updated = [...instructions];
    updated[index] = value;
    setInstructions(updated);
  };

  const removeStep = (index: number) => {
    setInstructions(instructions.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!recipeName.trim() || !yieldQuantity || !yieldUnit) {
      Alert.alert('Validation Error', 'Recipe name, yield quantity and unit are required');
      return;
    }

    try {
      await backendService.updateRecipe(recipeId, {
        name: recipeName,
        description,
        servings: Math.max(1, parseInt(yieldQuantity, 10) || 1),
        prep_time: prepTime ? parseInt(prepTime, 10) : undefined,
        cook_time: cookTime ? parseInt(cookTime, 10) : undefined,
        version,
        ingredients: ingredients.map(i => ({
          product_id: i.productId,
          quantity: Number(i.quantity),
          unit: (i.unit || '').toLowerCase(),
          notes: i.notes ?? null,
        })),
        instructions: instructions.filter(s => s.trim()).length > 0 ? instructions.filter(s => s.trim()) : ['Add instructions'],
      });
      
      Alert.alert('Success', 'Recipe updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update recipe');
    }
  };

  const handleDelete = () => {
    confirmDelete({
      title: 'Delete Recipe',
      message: `Are you sure you want to delete ${recipeName}?`,
      itemName: recipeName,
      consequences: 'All recipe data will be permanently removed.',
      onConfirm: async () => {
        await backendService.deleteRecipe(recipeId);
        console.log('✅ Recipe deleted');
        Alert.alert('Success', 'Recipe deleted', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Recipe</Text>
        <Pressable onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={COLORS.error} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Recipe Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Margherita Pizza"
            placeholderTextColor={COLORS.textMuted}
            value={recipeName}
            onChangeText={setRecipeName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Classic Italian pizza with fresh mozzarella..."
            placeholderTextColor={COLORS.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.yieldSection}>
          <Text style={styles.sectionTitle}>Yield</Text>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Quantity *</Text>
              <TextInput
                style={styles.input}
                placeholder="4"
                placeholderTextColor={COLORS.textMuted}
                value={yieldQuantity}
                onChangeText={setYieldQuantity}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex2]}>
              <Text style={styles.label}>Unit *</Text>
              <TextInput
                style={styles.input}
                placeholder="portions"
                placeholderTextColor={COLORS.textMuted}
                value={yieldUnit}
                onChangeText={setYieldUnit}
              />
            </View>
          </View>
        </View>

        <View style={styles.timingSection}>
          <Text style={styles.sectionTitle}>Timing</Text>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Prep Time (min)</Text>
              <TextInput
                style={styles.input}
                placeholder="30"
                placeholderTextColor={COLORS.textMuted}
                value={prepTime}
                onChangeText={setPrepTime}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Cook Time (min)</Text>
              <TextInput
                style={styles.input}
                placeholder="15"
                placeholderTextColor={COLORS.textMuted}
                value={cookTime}
                onChangeText={setCookTime}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients ({ingredients.length})</Text>
          {ingredients.map((ing, index) => (
            <View key={index} style={styles.ingredientRow}>
              <View style={styles.ingredientInfo}>
                <View style={styles.ingredientNameRow}>
                  <Text style={styles.ingredientName}>{ing.productName}</Text>
                  {ing.supplierStranded && (
                    <View style={styles.strandedBadge} accessibilityLabel="Supplier stranded">
                      <Ionicons name="help-circle" size={18} color={COLORS.textMuted} />
                    </View>
                  )}
                </View>
                <Text style={styles.ingredientQty}>{ing.quantity} {ing.unit}</Text>
              </View>
              <Pressable onPress={() => removeIngredient(index)}>
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.addButton} onPress={handleAddIngredient}>
            <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            <Text style={styles.addButtonText}>Add Ingredient</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions ({instructions.length})</Text>
          {instructions.map((step, index) => (
            <View key={index} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{index + 1}.</Text>
              <TextInput
                style={[styles.input, styles.stepInput]}
                placeholder={`Step ${index + 1}`}
                placeholderTextColor={COLORS.textMuted}
                value={step}
                onChangeText={(v) => updateStep(index, v)}
                multiline
              />
              <Pressable onPress={() => removeStep(index)}>
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.addButton} onPress={addStep}>
            <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            <Text style={styles.addButtonText}>Add Step</Text>
          </Pressable>
        </View>

        <Modal visible={showIngredientModal} transparent animationType="slide">
          <Pressable style={styles.modalOverlay} onPress={() => setShowIngredientModal(false)}>
            <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Add Ingredient</Text>
              <TextInput
                style={styles.input}
                placeholder="Search ingredients..."
                placeholderTextColor={COLORS.textMuted}
                value={ingredientSearch}
                onChangeText={setIngredientSearch}
              />
              <ScrollView style={styles.ingredientList} keyboardShouldPersistTaps="handled">
                {filteredIngredients.slice(0, 50).map((p: any) => (
                  <Pressable
                    key={p.id ?? p.pk}
                    style={[styles.ingredientOption, selectedProduct && String(selectedProduct.id ?? selectedProduct.pk) === String(p.id ?? p.pk) && styles.ingredientOptionActive]}
                    onPress={() => { setSelectedProduct(p); setIngredientSearch(''); }}
                  >
                    <Text style={styles.ingredientOptionText}>{p.name}</Text>
                    <Text style={styles.ingredientOptionUnit}>{p.preferred_unit || p.unit || ''}</Text>
                  </Pressable>
                ))}
                {ingredientSearch.trim() && !filteredIngredients.some((p: any) => (p.name || '').toLowerCase() === ingredientSearch.trim().toLowerCase()) && (
                  <View style={styles.createNewHint}>
                    <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.createNewHintText}>
                      Create "{ingredientSearch.trim()}" as new ingredient (supplier stranded)
                    </Text>
                  </View>
                )}
              </ScrollView>
              <View style={styles.row}>
                <View style={[styles.inputContainer, styles.flex1]}>
                  <Text style={styles.label}>Quantity *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="100"
                    placeholderTextColor={COLORS.textMuted}
                    value={newIngQty}
                    onChangeText={setNewIngQty}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={[styles.inputContainer, styles.flex1]}>
                  <Text style={styles.label}>Unit</Text>
                  <View style={styles.unitRow}>
                    {commonUnits.map((u) => (
                      <Pressable
                        key={u}
                        style={[styles.unitChip, newIngUnit === u && styles.unitChipActive]}
                        onPress={() => setNewIngUnit(u)}
                      >
                        <Text style={[styles.unitChipText, newIngUnit === u && styles.unitChipTextActive]}>{u}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
              {!selectedProduct && ingredientSearch.trim() && (
                <>
                  <Pressable style={styles.checkRow} onPress={() => setNeedNewSupplier(!needNewSupplier)}>
                    <Ionicons name={needNewSupplier ? 'checkbox' : 'square-outline'} size={24} color={COLORS.primary} />
                    <Text style={styles.checkLabel}>Assign supplier (optional)</Text>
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
                </>
              )}
              <View style={styles.modalFooter}>
                <Pressable style={styles.modalBtnSecondary} onPress={() => setShowIngredientModal(false)}>
                  <Text style={styles.modalBtnTextSecondary}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.modalBtnPrimary} onPress={confirmAddIngredient}>
                  <Text style={styles.modalBtnTextPrimary}>
                    {selectedProduct ? 'Add' : ingredientSearch.trim() ? 'Create & Add' : 'Add'}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        <Pressable style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  yieldSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timingSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  section: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ingredientInfo: { flex: 1 },
  ingredientNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ingredientName: { fontSize: 16, fontWeight: '600', color: COLORS.foreground },
  strandedBadge: { opacity: 0.9 },
  ingredientQty: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  addButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.foreground },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepNumber: { fontSize: 16, fontWeight: '600', color: COLORS.primary, width: 24 },
  stepInput: { flex: 1, minHeight: 44 },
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
    maxHeight: '80%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.foreground, marginBottom: 16 },
  ingredientList: { maxHeight: 200, marginBottom: 16 },
  ingredientOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  ingredientOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '15' },
  ingredientOptionText: { fontSize: 16, color: COLORS.foreground },
  ingredientOptionUnit: { fontSize: 14, color: COLORS.textMuted },
  createNewHint: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: COLORS.primary + '12', borderRadius: 8, marginTop: 8 },
  createNewHintText: { flex: 1, fontSize: 14, color: COLORS.primary },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  checkLabel: { fontSize: 15, color: COLORS.foreground },
  unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  unitChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  unitChipText: { fontSize: 14, color: COLORS.textSecondary },
  unitChipTextActive: { color: COLORS.background },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 16 },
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
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

