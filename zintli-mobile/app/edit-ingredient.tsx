import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';

export default function EditIngredientScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ingredientId = parseInt(params.id as string);
  
  const [ingredientName, setIngredientName] = useState('');
  const [category, setCategory] = useState('');
  const [preferredUnit, setPreferredUnit] = useState('');
  const [baseQuantity, setBaseQuantity] = useState('1');
  const [equivalentQuantity, setEquivalentQuantity] = useState('');
  const [equivalentUnit, setEquivalentUnit] = useState('');
  const [packSize, setPackSize] = useState('');
  const [packCost, setPackCost] = useState('');
  const [taxType, setTaxType] = useState<'high' | 'low' | 'none'>('high');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  
  // Preferred supplier - load from API
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [preferredSupplierId, setPreferredSupplierId] = useState<number | null>(null);

  useEffect(() => {
    // TODO: Load suppliers from API
    console.log('📦 Loading suppliers...');
    setSuppliers([]);
  }, []);
  
  // Barcode variants
  const [variants, setVariants] = useState<Array<{barcode: string; size: string; price: string}>>([]);
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [variantBarcode, setVariantBarcode] = useState('');
  const [variantSize, setVariantSize] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [hasBarcode, setHasBarcode] = useState(true);

  const categories = ['Vegetables', 'Meat', 'Dairy', 'Grains', 'Spices', 'Other'];
  const commonUnits = ['unit', 'g', 'kg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];
  const taxOptions = [
    { value: 'high', label: 'VAT High (21%)', rate: 21 },
    { value: 'low', label: 'VAT Low (9%)', rate: 9 },
    { value: 'none', label: 'No VAT (0%)', rate: 0 },
  ];

  useEffect(() => {
    loadIngredient();
  }, []);

  const loadIngredient = async () => {
    const ingredients = await backendService.getIngredients();
    const ingredient = ingredients.find(i => i.id === ingredientId);
    
    if (ingredient) {
      setIngredientName(ingredient.name);
      setCategory(ingredient.category);
      setPreferredUnit(ingredient.preferred_unit);
      if (ingredient.conversion) {
        setEquivalentQuantity(ingredient.conversion.equivalent_quantity.toString());
        setEquivalentUnit(ingredient.conversion.equivalent_unit);
      }
      if (ingredient.supplier) {
        setPreferredSupplierId(ingredient.supplier.id || null);
        setPackSize(ingredient.supplier.pack_size.toString());
        setPackCost(ingredient.supplier.cost_per_pack.toString());
      }
      setTaxType(ingredient.tax_type);
      if (ingredient.nutritional_values) {
        setCalories(ingredient.nutritional_values.calories?.toString() || '');
        setProtein(ingredient.nutritional_values.protein?.toString() || '');
        setCarbs(ingredient.nutritional_values.carbs?.toString() || '');
        setFat(ingredient.nutritional_values.fat?.toString() || '');
      }
      if (ingredient.variants) {
        setVariants(ingredient.variants.map(v => ({
          barcode: v.barcode,
          size: v.size,
          price: v.price.toString(),
        })));
        setHasBarcode(true);
      } else if (ingredient.upc) {
        setHasBarcode(false);
      }
    }
  };

  const addVariant = () => {
    if (!variantBarcode.trim() || !variantSize.trim() || !variantPrice) {
      Alert.alert('Error', 'Barcode, size, and price are required');
      return;
    }

    setVariants([...variants, {
      barcode: variantBarcode,
      size: variantSize,
      price: variantPrice,
    }]);
    
    setVariantBarcode('');
    setVariantSize('');
    setVariantPrice('');
    setShowAddVariant(false);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!ingredientName.trim() || !preferredUnit) {
      Alert.alert('Validation Error', 'Name and preferred unit are required');
      return;
    }

    try {
      const updateData: any = {
        name: ingredientName.trim(),
        preferred_unit: preferredUnit,
      };

      if (category) updateData.category = category;
      if (equivalentQuantity && equivalentUnit) {
        updateData.conversion = {
          base_quantity: parseFloat(baseQuantity) || 1,
          equivalent_quantity: parseFloat(equivalentQuantity),
          equivalent_unit: equivalentUnit,
        };
      }

      if (preferredSupplierId && packSize && packCost) {
        updateData.supplier = {
          id: preferredSupplierId,
          pack_size: parseFloat(packSize),
          cost_per_pack: parseFloat(packCost),
        };
      }

      updateData.tax_type = taxType;

      if (calories || protein || carbs || fat) {
        updateData.nutritional_values = {
          calories: parseFloat(calories) || 0,
          protein: parseFloat(protein) || 0,
          carbs: parseFloat(carbs) || 0,
          fat: parseFloat(fat) || 0,
        };
      }

      if (variants.length > 0) {
        updateData.variants = variants.map(v => ({
          barcode: v.barcode,
          size: v.size,
          price: parseFloat(v.price),
        }));
      }

      await backendService.updateIngredient(ingredientId, updateData);
      
      Alert.alert('Success', 'Ingredient updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update ingredient');
    }
  };

  const handleDelete = () => {
    confirmDelete({
      title: 'Delete Ingredient',
      message: `Are you sure you want to delete ${ingredientName}?`,
      itemName: ingredientName,
      consequences: 'This ingredient will be permanently removed.',
      onConfirm: async () => {
        try {
          await backendService.deleteIngredient(ingredientId);
          console.log('✅ Ingredient deleted');
          Alert.alert('Success', 'Ingredient deleted', [
            { text: 'OK', onPress: () => router.back() }
          ]);
        } catch (error: any) {
          Alert.alert('Error', error.message || 'Failed to delete ingredient');
        }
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
        <Text style={styles.headerTitle}>Edit Ingredient</Text>
        <Pressable onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={COLORS.error} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Ingredient Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Fresh Basil"
            placeholderTextColor={COLORS.textMuted}
            value={ingredientName}
            onChangeText={setIngredientName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat}
                style={[
                  styles.categoryButton,
                  category === cat && styles.categoryButtonActive
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[
                  styles.categoryText,
                  category === cat && styles.categoryTextActive
                ]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Preferred Unit *</Text>
          <View style={styles.unitGrid}>
            {commonUnits.map((unit) => (
              <Pressable
                key={unit}
                style={[
                  styles.unitButton,
                  preferredUnit === unit && styles.unitButtonActive
                ]}
                onPress={() => setPreferredUnit(unit)}
              >
                <Text style={[
                  styles.unitText,
                  preferredUnit === unit && styles.unitTextActive
                ]}>
                  {unit}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.conversionSection}>
          <Text style={styles.sectionTitle}>Unit Conversion</Text>
          <Text style={styles.helpText}>
            Example: 25 grams = 1 cup OR 1 egg = 50 grams
          </Text>
          <View style={styles.conversionRow}>
            <TextInput
              style={[styles.input, styles.conversionInputSmall]}
              placeholder="1"
              placeholderTextColor={COLORS.textMuted}
              value={baseQuantity}
              onChangeText={setBaseQuantity}
              keyboardType="decimal-pad"
            />
            <Text style={styles.conversionLabel}>{preferredUnit || '...'} =</Text>
            <TextInput
              style={[styles.input, styles.conversionInput]}
              placeholder="50"
              placeholderTextColor={COLORS.textMuted}
              value={equivalentQuantity}
              onChangeText={setEquivalentQuantity}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={[styles.input, styles.conversionInput]}
              placeholder="g"
              placeholderTextColor={COLORS.textMuted}
              value={equivalentUnit}
              onChangeText={setEquivalentUnit}
            />
          </View>
        </View>

        {/* Preferred Supplier */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Preferred Supplier</Text>
          <Text style={styles.helpText}>Select a default supplier for this ingredient</Text>
          <View style={styles.supplierSelector}>
            {suppliers.map((supplier) => (
              <Pressable
                key={supplier.id}
                style={[
                  styles.supplierOption,
                  preferredSupplierId === supplier.id && styles.supplierOptionActive
                ]}
                onPress={() => setPreferredSupplierId(supplier.id!)}
              >
                <Ionicons
                  name={preferredSupplierId === supplier.id ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={preferredSupplierId === supplier.id ? COLORS.primary : COLORS.textMuted}
                />
                <Text style={[
                  styles.supplierOptionText,
                  preferredSupplierId === supplier.id && styles.supplierOptionTextActive
                ]}>
                  {supplier.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Barcode Variants */}
        <View style={styles.variantSection}>
          <View style={styles.variantHeader}>
            <Text style={styles.sectionTitle}>Barcodes & Variants</Text>
            <Pressable 
              style={styles.toggleButton}
              onPress={() => setHasBarcode(!hasBarcode)}
            >
              <Ionicons 
                name={hasBarcode ? "barcode" : "close-circle"} 
                size={16} 
                color={hasBarcode ? COLORS.primary : COLORS.error} 
              />
              <Text style={styles.toggleButtonText}>
                {hasBarcode ? 'Has Barcode' : 'No Barcode (UPC)'}
              </Text>
            </Pressable>
          </View>
          
          {!hasBarcode ? (
            <View style={styles.upcCard}>
              <Ionicons name="information-circle" size={20} color={COLORS.accent} />
              <Text style={styles.upcText}>
                UPC will be auto-generated for this ingredient
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.helpText}>
                Different sizes/formats with their own barcodes and prices
              </Text>
              
              {variants.map((variant, index) => (
                <View key={index} style={styles.variantCard}>
                  <View style={styles.variantInfo}>
                    <View style={styles.variantRow}>
                      <Ionicons name="barcode" size={16} color={COLORS.primary} />
                      <Text style={styles.variantBarcode}>{variant.barcode}</Text>
                    </View>
                    <Text style={styles.variantDetails}>
                      {variant.size} • ${variant.price}
                    </Text>
                  </View>
                  <Pressable onPress={() => removeVariant(index)}>
                    <Ionicons name="close-circle" size={24} color={COLORS.error} />
                  </Pressable>
                </View>
              ))}
              
              {showAddVariant ? (
                <View style={styles.addVariantForm}>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Barcode *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="5449000000996"
                      placeholderTextColor={COLORS.textMuted}
                      value={variantBarcode}
                      onChangeText={setVariantBarcode}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Size *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="330ml"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantSize}
                        onChangeText={setVariantSize}
                      />
                    </View>
                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Price *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="1.50"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantPrice}
                        onChangeText={setVariantPrice}
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>
                  <View style={styles.variantButtonRow}>
                    <Pressable style={styles.addVariantButton} onPress={addVariant}>
                      <Text style={styles.addVariantButtonText}>Add Variant</Text>
                    </Pressable>
                    <Pressable 
                      style={styles.cancelVariantButton} 
                      onPress={() => setShowAddVariant(false)}
                    >
                      <Text style={styles.cancelVariantButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable 
                  style={styles.addVariantBtn} 
                  onPress={() => setShowAddVariant(true)}
                >
                  <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.addVariantBtnText}>Add Barcode Variant</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

        <View style={styles.nutritionSection}>
          <Text style={styles.sectionTitle}>Nutritional Values (per 100g)</Text>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Calories</Text>
              <TextInput
                style={styles.input}
                placeholder="250"
                placeholderTextColor={COLORS.textMuted}
                value={calories}
                onChangeText={setCalories}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="12.5"
                placeholderTextColor={COLORS.textMuted}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="30.0"
                placeholderTextColor={COLORS.textMuted}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="8.5"
                placeholderTextColor={COLORS.textMuted}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        <View style={styles.taxSection}>
          <Text style={styles.sectionTitle}>Tax (VAT)</Text>
          <View style={styles.taxGrid}>
            {taxOptions.map((tax) => (
              <Pressable
                key={tax.value}
                style={[
                  styles.taxButton,
                  taxType === tax.value && styles.taxButtonActive
                ]}
                onPress={() => setTaxType(tax.value as any)}
              >
                <Ionicons 
                  name={taxType === tax.value ? "radio-button-on" : "radio-button-off"} 
                  size={20} 
                  color={taxType === tax.value ? COLORS.primary : COLORS.textMuted} 
                />
                <View style={styles.taxInfo}>
                  <Text style={[
                    styles.taxLabel,
                    taxType === tax.value && styles.taxLabelActive
                  ]}>
                    {tax.label}
                  </Text>
                  <Text style={styles.taxRate}>{tax.rate}%</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  categoryTextActive: {
    color: COLORS.background,
  },
  unitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  unitButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  unitText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  unitTextActive: {
    color: COLORS.background,
  },
  conversionSection: {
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
  conversionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  conversionLabel: {
    fontSize: 16,
    color: COLORS.foreground,
    fontWeight: '600',
  },
  conversionInput: {
    flex: 1,
  },
  conversionInputSmall: {
    width: 60,
    textAlign: 'center',
  },
  nutritionSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxGrid: {
    gap: 8,
  },
  taxButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxButtonActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  taxInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  taxLabelActive: {
    color: COLORS.foreground,
  },
  taxRate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: -4,
  },
  supplierSelector: {
    gap: 8,
  },
  supplierOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  supplierOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  supplierOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  supplierOptionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  variantSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  variantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  upcCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accent + '15',
    padding: 14,
    borderRadius: 8,
  },
  upcText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  variantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  variantInfo: {
    flex: 1,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  variantBarcode: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  variantDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  addVariantForm: {
    backgroundColor: COLORS.primary + '10',
    padding: 14,
    borderRadius: 8,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  variantButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addVariantButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  addVariantButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelVariantButton: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelVariantButtonText: {
    color: COLORS.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  addVariantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  addVariantBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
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

