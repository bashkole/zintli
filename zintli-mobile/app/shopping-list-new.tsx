import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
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
  const [listName, setListName] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);

  useEffect(() => {
    // TODO: Load suppliers from API
    console.log('📦 Loading suppliers...');
    setSuppliers([]);
  }, []);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  
  // Add item form
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIngredient, setSelectedIngredient] = useState<any>(null);
  const [itemQuantity, setItemQuantity] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSize, setItemSize] = useState('');

  const supplierProducts = [
    { id: 1, name: 'Eggs', size: '12 units', price: '4.50', barcode: '123456789012', in_catalog: true },
    { id: 2, name: 'Milk', size: '1L', price: '2.50', barcode: '123456789013', in_catalog: true },
    { id: 3, name: 'Flour', size: '1kg', price: '1.80', barcode: '123456789014', in_catalog: true },
  ];

  useEffect(() => {
    if (suppliers.length > 0) {
      setSelectedSupplierId(suppliers[0].id);
    }
  }, []);

  const addItem = () => {
    if (!selectedIngredient || !itemQuantity) {
      Alert.alert('Error', 'Please select an ingredient and enter quantity');
      return;
    }

    const newItem: ShoppingItem = {
      ingredient_name: selectedIngredient.name,
      quantity: itemQuantity,
      unit: selectedIngredient.unit || 'units',
      price: itemPrice,
      variant_size: itemSize,
      in_supplier_catalog: selectedIngredient.in_catalog || false,
      barcode: selectedIngredient.barcode,
    };

    setItems([...items, newItem]);
    setShowAddForm(false);
    setSelectedIngredient(null);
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

    if (!selectedSupplierId) {
      Alert.alert('Error', 'Please select a supplier');
      return;
    }

    if (items.length === 0) {
      Alert.alert('Error', 'Please add at least one item');
      return;
    }

    try {
      const supplierName = suppliers.find(s => s.id === selectedSupplierId)?.name || 'Unknown';
      
      const listData = {
        name: listName,
        supplier: supplierName,
        items: items.length,
        status: 'draft' as const,
      };
      
      console.log('Creating shopping list:', listData);
      
      // Save to backend service
      const result = await backendService.createShoppingList(listData);
      
      console.log('✅ Shopping list saved:', result);

      Alert.alert(
        'Shopping List Created!',
        `"${listName}"\n\nSupplier: ${supplierName}\nItems: ${items.length}`,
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
          <Text style={styles.sectionTitle}>Select Supplier *</Text>
          <Text style={styles.helpText}>
            All products will be ordered from this supplier
          </Text>
          <View style={styles.supplierGrid}>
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
                  {supplierProducts
                    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((product) => (
                      <Pressable
                        key={product.id}
                        style={styles.productOption}
                        onPress={() => {
                          setSelectedIngredient(product);
                          setItemPrice(product.price);
                          setItemSize(product.size);
                        }}
                      >
                        <Ionicons name="cube" size={16} color={COLORS.primary} />
                        <View style={styles.productInfo}>
                          <Text style={styles.productName}>{product.name}</Text>
                          <Text style={styles.productDetails}>{product.size} • ${product.price}</Text>
                        </View>
                      </Pressable>
                    ))}
                  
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
                      <Text style={styles.label}>Price</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="0.00"
                        placeholderTextColor={COLORS.textMuted}
                        value={itemPrice}
                        onChangeText={setItemPrice}
                        keyboardType="decimal-pad"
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

