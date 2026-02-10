import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface RecipeIngredient {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  notes?: string;
  supplierStranded?: boolean;
}

export default function CreateRecipeScreen() {
  const router = useRouter();
  const [recipeName, setRecipeName] = useState('');
  const [description, setDescription] = useState('');
  
  // Yield system
  const [yieldQuantity, setYieldQuantity] = useState('4');
  const [yieldUnit, setYieldUnit] = useState('portions');
  
  // Batch toggle - allows recipe to be used as ingredient
  const [isBatch, setIsBatch] = useState(false);
  
  // Equivalents
  const [equivalents, setEquivalents] = useState<Array<{quantity: string; unit: string}>>([
    { quantity: '', unit: '' }
  ]);
  
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  
  // Ingredients and instructions
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [instructions, setInstructions] = useState<string[]>([]);
  
  // Ingredient picker modal
  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [availableIngredients, setAvailableIngredients] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [newIngQty, setNewIngQty] = useState('');
  const [newIngUnit, setNewIngUnit] = useState('g');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [needNewSupplier, setNeedNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  
  const yieldUnits = ['portions', 'pcs', 'servings', 'kg', 'g', 'l', 'ml', 'units'];
  const commonUnits = ['g', 'kg', 'ml', 'l', 'unit', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];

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

  const addEquivalent = () => {
    setEquivalents([...equivalents, { quantity: '', unit: '' }]);
  };

  const removeEquivalent = (index: number) => {
    setEquivalents(equivalents.filter((_, i) => i !== index));
  };

  const updateEquivalent = (index: number, field: 'quantity' | 'unit', value: string) => {
    const updated = [...equivalents];
    updated[index][field] = value;
    setEquivalents(updated);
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

  const handleCreate = async () => {
    if (!recipeName.trim()) {
      Alert.alert('Validation Error', 'Recipe name is required');
      return;
    }
    
    if (!yieldQuantity || !yieldUnit) {
      Alert.alert('Validation Error', 'Yield quantity and unit are required');
      return;
    }
    
    try {
      // Filter out empty equivalents
      const validEquivalents = equivalents.filter(eq => eq.quantity && eq.unit);
      
      const recipeData = {
        name: recipeName.trim(),
        description: description?.trim() ?? undefined,
        yield: {
          quantity: Number(parseFloat(yieldQuantity)) || 1,
          unit: (yieldUnit || '').toLowerCase(),
          equivalents: validEquivalents.map(eq => ({
            quantity: Number(parseFloat(eq.quantity)) || 0,
            unit: (eq.unit || '').toLowerCase(),
          })),
        },
        prep_time: prepTime ? parseInt(prepTime, 10) : undefined,
        cook_time: cookTime ? parseInt(cookTime, 10) : undefined,
        ingredients: ingredients.map(i => ({
          productId: i.productId,
          product_id: i.productId,
          quantity: Number(i.quantity),
          unit: (i.unit || '').toLowerCase(),
          notes: i.notes ?? null,
        })),
        instructions: instructions.filter(s => s.trim()).length > 0
          ? instructions.filter(s => s.trim())
          : ['Add instructions in edit screen'],
      };
      
      console.log('Creating recipe:', recipeData);
      
      // Save to backend service
      const backendService = await import('../src/services/backend');
      const result = await backendService.default.createRecipe(recipeData);
      
      console.log('✅ Recipe saved:', result);
      
      const yieldText = `${yieldQuantity} ${yieldUnit}`;
      const eqText = validEquivalents.length > 0 
        ? '\n\nEquivalents:\n' + validEquivalents.map(eq => `  = ${eq.quantity} ${eq.unit}`).join('\n')
        : '';
      
      Alert.alert(
        'Recipe Created!',
        `"${recipeName}"\n\nYield: ${yieldText}${eqText}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error('❌ Failed to create recipe:', error);
      Alert.alert('Error', error.message || 'Failed to create recipe');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>New Recipe</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Recipe Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Classic Margherita Pizza"
            placeholderTextColor={COLORS.textMuted}
            value={recipeName}
            onChangeText={setRecipeName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Traditional Italian pizza with fresh basil..."
            placeholderTextColor={COLORS.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Yield Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recipe Yield *</Text>
          <Text style={styles.sectionSubtitle}>
            How much does this recipe make?
          </Text>
          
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
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.unitScroll}
              >
                {yieldUnits.map((unit) => (
                  <Pressable
                    key={unit}
                    style={[
                      styles.unitButton,
                      yieldUnit === unit && styles.unitButtonActive
                    ]}
                    onPress={() => setYieldUnit(unit)}
                  >
                    <Text style={[
                      styles.unitButtonText,
                      yieldUnit === unit && styles.unitButtonTextActive
                    ]}>
                      {unit}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>

          {/* Equivalents */}
          <View style={styles.equivalentsSection}>
            <View style={styles.equivalentsHeader}>
              <Text style={styles.label}>Equivalents (optional)</Text>
              <Text style={styles.helpText}>
                e.g., 4 portions = 1 pizza = 1 kg
              </Text>
            </View>
            
            {equivalents.map((eq, index) => (
              <View key={index} style={styles.equivalentRow}>
                <Text style={styles.equalsSign}>=</Text>
                <TextInput
                  style={[styles.input, styles.equivalentInput]}
                  placeholder="1"
                  placeholderTextColor={COLORS.textMuted}
                  value={eq.quantity}
                  onChangeText={(value) => updateEquivalent(index, 'quantity', value)}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, styles.equivalentInput]}
                  placeholder="pizza"
                  placeholderTextColor={COLORS.textMuted}
                  value={eq.unit}
                  onChangeText={(value) => updateEquivalent(index, 'unit', value)}
                />
                {equivalents.length > 1 && (
                  <Pressable onPress={() => removeEquivalent(index)}>
                    <Ionicons name="close-circle" size={24} color={COLORS.error} />
                  </Pressable>
                )}
              </View>
            ))}
            
            <Pressable style={styles.addEquivalentButton} onPress={addEquivalent}>
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              <Text style={styles.addEquivalentText}>Add Equivalent</Text>
            </Pressable>
          </View>
        </View>

        {/* Batch Toggle */}
        <View style={styles.batchSection}>
          <Pressable 
            style={styles.batchToggle}
            onPress={() => setIsBatch(!isBatch)}
          >
            <View style={styles.batchInfo}>
              <View style={styles.batchHeader}>
                <Ionicons name="cube" size={20} color={COLORS.primary} />
                <Text style={styles.batchTitle}>Use as Batch Ingredient</Text>
              </View>
              <Text style={styles.batchDescription}>
                Enable this to use this recipe as an ingredient in other recipes
              </Text>
            </View>
            <View style={[styles.toggleCircle, isBatch && styles.toggleActive]}>
              {isBatch && <Ionicons name="checkmark" size={18} color={COLORS.background} />}
            </View>
          </Pressable>
          
          {isBatch && (
            <View style={styles.batchNote}>
              <Ionicons name="information-circle" size={16} color={COLORS.accent} />
              <Text style={styles.batchNoteText}>
                This recipe will be available in the ingredients list when creating other recipes
              </Text>
            </View>
          )}
        </View>

        {/* Times */}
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

        <Pressable style={styles.saveButton} onPress={handleCreate}>
          <Text style={styles.saveButtonText}>Create Recipe</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.foreground,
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
    height: 100,
    paddingTop: 14,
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
  section: {
    gap: 12,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: -8,
  },
  unitScroll: {
    maxHeight: 44,
  },
  unitButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  unitButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  unitButtonTextActive: {
    color: COLORS.background,
  },
  equivalentsSection: {
    gap: 12,
    marginTop: 8,
  },
  equivalentsHeader: {
    gap: 4,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  equivalentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  equalsSign: {
    fontSize: 18,
    color: COLORS.primary,
    fontWeight: 'bold',
    width: 20,
  },
  equivalentInput: {
    flex: 1,
  },
  addEquivalentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  addEquivalentText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  batchSection: {
    gap: 12,
  },
  batchToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  batchInfo: {
    flex: 1,
    marginRight: 12,
  },
  batchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  batchTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  batchDescription: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  toggleCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  batchNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.accent + '15',
    padding: 12,
    borderRadius: 8,
  },
  batchNoteText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.foreground,
    lineHeight: 16,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ingredientInfo: { flex: 1 },
  ingredientNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ingredientName: { fontSize: 16, fontWeight: '600', color: COLORS.foreground },
  strandedBadge: { opacity: 0.9 },
  ingredientQty: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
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

