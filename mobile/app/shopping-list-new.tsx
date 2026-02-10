import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface ShoppingItem {
  ingredient_id?: number;
  ingredient_name: string;
  quantity: string;
  unit: string;
  price?: string;
  barcode?: string;
  variant_size?: string;
  in_supplier_catalog: boolean;
}

export default function ShoppingListNewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    addScannedProductId?: string;
    addScannedName?: string;
    addScannedUnit?: string;
  }>();
  const [listName, setListName] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      console.log('📦 Loading suppliers...');
      const allSuppliers = await backendService.getSuppliers();
      setSuppliers(Array.isArray(allSuppliers) ? allSuppliers : []);
      console.log(`✅ Loaded ${allSuppliers.length} suppliers`);
      
      // Auto-select first supplier if available
      if (allSuppliers.length > 0) {
        setSelectedSupplierId(allSuppliers[0].id);
      }
    } catch (error) {
      console.error('Failed to load suppliers:', error);
      setSuppliers([]);
    }
  };
  const [items, setItems] = useState<ShoppingItem[]>([]);
  
  // Add item form
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIngredient, setSelectedIngredient] = useState<any>(null);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [showPackageOptions, setShowPackageOptions] = useState(false);
  const [itemQuantity, setItemQuantity] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSize, setItemSize] = useState('');
  
  // Load ingredients (not hardcoded products!)
  const [ingredients, setIngredients] = useState<any[]>([]);

  useEffect(() => {
    loadIngredients();
  }, []);

  useEffect(() => {
    const id = params.addScannedProductId;
    const name = params.addScannedName;
    const unit = (params.addScannedUnit || 'units').toLowerCase();
    if (id && name) {
      setItems((prev) => [
        ...prev,
        {
          ingredient_name: name,
          quantity: '1',
          unit,
          in_supplier_catalog: false,
        },
      ]);
      router.setParams({
        addScannedProductId: '',
        addScannedName: '',
        addScannedUnit: '',
      });
    }
  }, [params.addScannedProductId, params.addScannedName, params.addScannedUnit]);

  const loadIngredients = async () => {
    try {
      console.log('📦 Loading ingredients...');
      const allIngredients = await backendService.getIngredients();
      setIngredients(Array.isArray(allIngredients) ? allIngredients : []);
      console.log(`✅ Loaded ${allIngredients.length} ingredients`);
    } catch (error) {
      console.error('Failed to load ingredients:', error);
      setIngredients([]);
    }
  };

  const addItem = () => {
    if (!selectedIngredient || !itemQuantity) {
      Alert.alert('Error', 'Please select an ingredient and enter quantity');
      return;
    }

    const newItem: ShoppingItem = {
      ingredient_name: selectedIngredient.name,
      quantity: itemQuantity,
      unit: (selectedPackage?.unit || selectedIngredient.unit || 'units').toLowerCase(),
      price: selectedPackage?.price || itemPrice,
      variant_size: selectedPackage?.size_label || itemSize,
      in_supplier_catalog: selectedIngredient.in_catalog || false,
      barcode: selectedPackage?.barcode || selectedIngredient.barcode,
    };

    setItems([...items, newItem]);
    setShowAddForm(false);
    setSelectedIngredient(null);
    setSelectedPackage(null);
    setShowPackageOptions(false);
    setItemQuantity('');
    setItemPrice('');
    setItemSize('');
    setSearchQuery('');
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleScanBarcode = () => {
    router.push({
      pathname: '/barcode-scanner',
      params: { mode: 'add', shopping_list: 'current' }
    });
  };

  const handleCreate = async () => {
    if (!listName.trim()) {
      Alert.alert('Error', 'Please enter a list name');
      return;
    }

    // Supplier is optional - can create list without supplier
    if (items.length === 0) {
      Alert.alert('Error', 'Please add at least one item');
      return;
    }

    try {
      const supplierName = selectedSupplierId 
        ? suppliers.find(s => s.id === selectedSupplierId)?.name 
        : 'General';
      
      const listData = {
        name: listName,
        supplier: supplierName || 'General',
        items: items.length,
        status: 'draft' as const,
      };
      
      console.log('Creating shopping list:', listData);
      
      // Save to backend service
      const result = await backendService.createShoppingList(listData);
      
      console.log('✅ Shopping list saved:', result);

      Alert.alert(
        'Shopping List Created!',
        `"${listName}"\n\nSupplier: ${supplierName || 'General'}\nItems: ${items.length}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error('❌ Failed to create shopping list:', error);
      Alert.alert('Error', error.message || 'Failed to create shopping list');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>New Shopping List</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {/* List Name */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>List Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Weekly Order - Fresh Foods"
            placeholderTextColor={COLORS.textMuted}
            value={listName}
            onChangeText={setListName}
          />
        </View>

        {/* Supplier Selection - DROPDOWN/RADIO */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Supplier (optional)</Text>
          <Text style={styles.helpText}>
            Choose a supplier or leave as General
          </Text>
          {suppliers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="information-circle" size={20} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No suppliers yet. Proceed without one.</Text>
            </View>
          ) : (
          <View style={styles.supplierGrid}>
            <Pressable
              style={[
                styles.supplierOption,
                selectedSupplierId === null && styles.supplierOptionActive
              ]}
              onPress={() => setSelectedSupplierId(null)}
            >
              <Ionicons 
                name={selectedSupplierId === null ? "radio-button-on" : "radio-button-off"} 
                size={20} 
                color={selectedSupplierId === null ? COLORS.primary : COLORS.textMuted} 
              />
              <Text style={[
                styles.supplierText,
                selectedSupplierId === null && styles.supplierTextActive
              ]}>
                General
              </Text>
            </Pressable>
            
            {suppliers.map((supplier) => (
              <Pressable
                key={supplier.id}
                style={[
                  styles.supplierOption,
                  selectedSupplierId === supplier.id && styles.supplierOptionActive
                ]}
                onPress={() => setSelectedSupplierId(supplier.id)}
              >
                <Ionicons 
                  name={selectedSupplierId === supplier.id ? "radio-button-on" : "radio-button-off"} 
                  size={20} 
                  color={selectedSupplierId === supplier.id ? COLORS.primary : COLORS.textMuted} 
                />
                <Text style={[
                  styles.supplierText,
                  selectedSupplierId === supplier.id && styles.supplierTextActive
                ]}>
                  {supplier.name}
                </Text>
              </Pressable>
            ))}
          </View>
          )}
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.itemsHeader}>
            <Text style={styles.sectionTitle}>Items ({items.length})</Text>
            <Pressable style={styles.scanButton} onPress={handleScanBarcode}>
              <Ionicons name="barcode" size={20} color={COLORS.primary} />
              <Text style={styles.scanButtonText}>Scan</Text>
            </Pressable>
          </View>

          {items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.ingredient_name}</Text>
                <Text style={styles.itemDetails}>
                  {item.quantity} {item.unit}
                  {item.variant_size && ` • ${item.variant_size}`}
                  {item.price && ` • $${item.price}`}
                </Text>
                {!item.in_supplier_catalog && (
                  <View style={styles.newItemBadge}>
                    <Ionicons name="alert-circle" size={12} color={COLORS.accent} />
                    <Text style={styles.newItemText}>Pending approval</Text>
                  </View>
                )}
              </View>
              <Pressable onPress={() => removeItem(index)}>
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </Pressable>
            </View>
          ))}

          {/* Add Item Form */}
          {showAddForm ? (
            <View style={styles.addItemForm}>
              <Text style={styles.formTitle}>Add Item</Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Search Product</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Search supplier products..."
                  placeholderTextColor={COLORS.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              {searchQuery && (
                <View style={styles.searchResults}>
                  {ingredients
                    .filter(ing => ing?.name?.toLowerCase().includes(searchQuery.toLowerCase()))
                    .slice(0, 10)
                    .map((ingredient) => (
                      <Pressable
                        key={ingredient.id}
                        style={styles.productOption}
                        onPress={() => {
                          const ingData = {
                            ...ingredient,
                            name: ingredient.name,
                            unit: ingredient.preferred_unit || 'units',
                            in_catalog: true,
                          };
                          setSelectedIngredient(ingData);
                          setSearchQuery('');
                          
                          // If ingredient has package variants, show them
                          if (ingredient.package_variants && ingredient.package_variants.length > 0) {
                            setShowPackageOptions(true);
                          } else if (ingredient.cost_per_pack) {
                            // Use single package info
                            setItemPrice(ingredient.cost_per_pack.toString());
                            setItemSize(`${ingredient.pack_size} ${ingredient.pack_unit || ingredient.preferred_unit || 'units'}`);
                          }
                        }}
                      >
                        <Ionicons name="nutrition" size={16} color={COLORS.primary} />
                        <View style={styles.productInfo}>
                          <Text style={styles.productName}>{ingredient.name}</Text>
                          <Text style={styles.productDetails}>
                            {ingredient.preferred_unit || 'units'}
                            {ingredient.package_variants && ` • ${ingredient.package_variants.length} package options`}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                    
                  {ingredients.filter(ing => ing?.name?.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                    <Text style={styles.noResults}>No ingredients found</Text>
                  )}
                  
                  <Pressable
                    style={styles.createNewOption}
                    onPress={() => {
                      Alert.alert(
                        'Product Not in Catalog',
                        'This product will be added to supplier after invoice approval',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Add Anyway',
                            onPress: () => {
                              setSelectedIngredient({
                                name: searchQuery,
                                in_catalog: false,
                                unit: 'units'
                              });
                            }
                          }
                        ]
                      );
                    }}
                  >
                    <Ionicons name="add-circle" size={16} color={COLORS.accent} />
                    <Text style={styles.createNewText}>
                      Product not in supplier catalog? Add it
                    </Text>
                  </Pressable>
                </View>
              )}

              {selectedIngredient && (
                <>
                  <View style={styles.selectedProduct}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                    <Text style={styles.selectedProductText}>
                      {selectedIngredient.name} selected
                    </Text>
                  </View>

                  {/* Package Options (if multiple variants available) */}
                  {showPackageOptions && selectedIngredient.package_variants && (
                    <View style={styles.packageOptionsContainer}>
                      <Text style={styles.label}>Select Package Size *</Text>
                      {selectedIngredient.package_variants.map((pkg: any, index: number) => (
                        <Pressable
                          key={index}
                          style={[
                            styles.packageOption,
                            selectedPackage === pkg && styles.packageOptionActive
                          ]}
                          onPress={() => {
                            setSelectedPackage(pkg);
                            setItemPrice(pkg.price.toString());
                            setItemSize(`${pkg.size} ${pkg.unit}`);
                          }}
                        >
                          <View style={styles.packageInfo}>
                            <Text style={styles.packageSize}>{pkg.size} {pkg.unit}</Text>
                            {pkg.supplier_name && (
                              <Text style={styles.packageSupplier}>from {pkg.supplier_name}</Text>
                            )}
                          </View>
                          <Text style={styles.packagePrice}>${pkg.price}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  <View style={styles.row}>
                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Quantity *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="10"
                        placeholderTextColor={COLORS.textMuted}
                        value={itemQuantity}
                        onChangeText={setItemQuantity}
                        keyboardType="numeric"
                      />
                    </View>

                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Price {selectedPackage && '(auto-filled)'}</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="0.00"
                        placeholderTextColor={COLORS.textMuted}
                        value={itemPrice}
                        onChangeText={setItemPrice}
                        keyboardType="decimal-pad"
                        editable={!selectedPackage}
                      />
                    </View>
                  </View>

                  <View style={styles.buttonRow}>
                    <Pressable style={styles.addButton} onPress={addItem}>
                      <Text style={styles.addButtonText}>Add Item</Text>
                    </Pressable>
                    <Pressable style={styles.cancelButton} onPress={() => {
                      setShowAddForm(false);
                      setSelectedIngredient(null);
                      setSearchQuery('');
                    }}>
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          ) : (
            <Pressable style={styles.addItemButton} onPress={() => setShowAddForm(true)}>
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
              <Text style={styles.addItemButtonText}>Add Item</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={20} color={COLORS.accent} />
          <Text style={styles.infoText}>
            Products not in supplier catalog will be marked as "Pending approval" and added after invoice confirmation
          </Text>
        </View>

        <Pressable style={styles.createButton} onPress={handleCreate}>
          <Text style={styles.createButtonText}>Create Shopping List</Text>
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
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  helpText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 12,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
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
  supplierGrid: {
    gap: 8,
  },
  supplierOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  supplierOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  supplierText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  supplierTextActive: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary + '20',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  scanButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  itemDetails: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  newItemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  newItemText: {
    fontSize: 11,
    color: COLORS.accent,
    fontWeight: '600',
  },
  addItemForm: {
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    gap: 12,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  searchResults: {
    maxHeight: 200,
    gap: 6,
  },
  productOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  productDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  createNewOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent + '15',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  createNewText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
  },
  noResults: {
    padding: 16,
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 14,
  },
  packageOptionsContainer: {
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  packageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  packageOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  packageInfo: {
    flex: 1,
  },
  packageSize: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  packageSupplier: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  packagePrice: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textMuted,
  },
  selectedProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary + '15',
    padding: 10,
    borderRadius: 8,
  },
  selectedProductText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    color: COLORS.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  addItemButton: {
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
  addItemButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accent + '15',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 40,
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
});

