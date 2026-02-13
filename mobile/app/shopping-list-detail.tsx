import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput, Modal, Share } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

interface ShoppingItem {
  id?: string;
  ingredient: string;
  quantity: string;
  unit: string;
  checked?: boolean;
  supplierId?: string | null;
  supplierName?: string;
}

export default function ShoppingListDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const listId = String(params.id ?? '');
  
  const [shoppingList, setShoppingList] = useState<any>(null);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  
  // Form fields
  const [itemIngredient, setItemIngredient] = useState('');
  const [itemQuantity, setItemQuantity] = useState('');
  const [itemUnit, setItemUnit] = useState('');
  const [itemSize, setItemSize] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemNotInSupplierDB, setItemNotInSupplierDB] = useState(false);
  
  // Selected product/ingredient id for API (when adding from picker)
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  // Ingredients for autocomplete
  const [availableIngredients, setAvailableIngredients] = useState<any[]>([]);
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [showIngredientPicker, setShowIngredientPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const supplierGroups = useMemo(() => {
    const groups = new Map<string, { supplierId: string | null; supplierName: string; items: ShoppingItem[] }>();

    items.forEach((item) => {
      const supplierId = item.supplierId ?? null;
      const supplierName = item.supplierName || 'Unassigned';
      const key = supplierId || `name:${supplierName.toLowerCase()}`;
      const existing = groups.get(key);

      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(key, { supplierId, supplierName, items: [item] });
      }
    });

    return Array.from(groups.values()).sort((a, b) => a.supplierName.localeCompare(b.supplierName));
  }, [items]);

  useEffect(() => {
    loadList();
    loadIngredients();
  }, []);

  const loadIngredients = async () => {
    try {
      const ingredients = await backendService.getIngredients();
      setAvailableIngredients(Array.isArray(ingredients) ? ingredients : []);
      console.log(`✅ Loaded ${ingredients.length} ingredients for shopping list`);
    } catch (error) {
      console.error('Failed to load ingredients:', error);
      setAvailableIngredients([]);
    }
  };

  const loadList = async () => {
    try {
      console.log(`📖 Loading shopping list ${listId}...`);
      const list = await backendService.getShoppingList(listId);
      console.log('Shopping list data:', list);
      
      if (list) {
        // Add missing fields with defaults
        const listWithDefaults = {
          ...list,
          status: list.status || 'draft',
          supplier: list.supplier || 'General',
          items: Array.isArray(list.items) ? list.items : [],
        };
        setShoppingList(listWithDefaults);
        setItems(Array.isArray(list.items) ? list.items : []);
      } else {
        console.warn('⚠️ Shopping list not found');
        setShoppingList(null);
        setItems([]);
      }
    } catch (error) {
      console.error('Failed to load shopping list:', error);
      setShoppingList(null);
      setItems([]);
    }
  };

  const resolveProductId = (): string | null => {
    if (selectedProductId) return selectedProductId;
    const name = itemIngredient.trim().toLowerCase();
    const match = availableIngredients.find(
      (ing) => ing?.name?.toLowerCase() === name
    );
    return match?.id != null ? String(match.id) : null;
  };

  const handleAddItem = async () => {
    if (!itemIngredient.trim() || !itemQuantity.trim()) {
      Alert.alert('Validation Error', 'Ingredient and quantity are required');
      return;
    }

    const qty = parseFloat(itemQuantity.trim());
    if (Number.isNaN(qty) || qty <= 0) {
      Alert.alert('Validation Error', 'Enter a valid quantity');
      return;
    }

    const unit = itemUnit.trim() || 'units';

    if (editingIndex !== null && items[editingIndex]?.id) {
      try {
        setSaving(true);
        await backendService.updateShoppingListItem(listId, items[editingIndex].id!, {
          quantity: qty,
          unit,
        });
        await loadList();
        closeModal();
      } catch (e: any) {
        Alert.alert('Error', e?.message ?? 'Failed to update item');
      } finally {
        setSaving(false);
      }
      return;
    }

    const productId = resolveProductId();
    if (!productId) {
      Alert.alert(
        'Cannot save',
        'Select an ingredient from the list above so it can be saved to your shopping list. Custom names are not saved yet.'
      );
      return;
    }

    try {
      setSaving(true);
      await backendService.addShoppingListItem(listId, {
        productId,
        quantity: qty,
        unit,
        notes: null,
      });
      await loadList();
      closeModal();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to add item');
    } finally {
      setSaving(false);
    }
  };

  const handleEditItem = (index: number) => {
    const item = items[index];
    setItemIngredient(item.ingredient);
    setItemQuantity(item.quantity);
    setItemUnit(item.unit);
    setSelectedProductId((item as any).productId ? String((item as any).productId) : null);
    setEditingIndex(index);
    setShowAddModal(true);
  };

  const handleRemoveItem = (index: number) => {
    const item = items[index];
    Alert.alert(
      'Remove Item',
      `Remove ${item.ingredient}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (item.id) {
              try {
                setSaving(true);
                await backendService.deleteShoppingListItem(listId, item.id);
                await loadList();
              } catch (e: any) {
                Alert.alert('Error', e?.message ?? 'Failed to remove item');
              } finally {
                setSaving(false);
              }
            } else {
              setItems(items.filter((_, i) => i !== index));
            }
          },
        },
      ]
    );
  };

  const toggleItemChecked = async (index: number) => {
    const item = items[index];
    const newChecked = !item.checked;
    if (item.id) {
      try {
        setSaving(true);
        await backendService.checkShoppingListItem(listId, item.id, newChecked);
        await loadList();
      } catch (e: any) {
        Alert.alert('Error', e?.message ?? 'Failed to update');
      } finally {
        setSaving(false);
      }
    } else {
      const updatedItems = [...items];
      updatedItems[index] = { ...item, checked: newChecked };
      setItems(updatedItems);
    }
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingIndex(null);
    setItemIngredient('');
    setItemQuantity('');
    setItemUnit('');
    setItemSize('');
    setItemPrice('');
    setItemNotInSupplierDB(false);
    setSelectedProductId(null);
    setShowIngredientPicker(false);
    setIngredientSearch('');
  };

  const handleEditList = async () => {
    Alert.prompt(
      'Edit List Name',
      'Enter new name for this list',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (newName?: string) => {
            if (newName && newName.trim()) {
              try {
                console.log(`📝 Updating shopping list ${listId} name to: ${newName.trim()}`);
                await backendService.updateShoppingList(listId, { name: newName.trim() });
                setShoppingList({ ...shoppingList, name: newName.trim() });
                Alert.alert('Success', 'List name updated');
              } catch (error: any) {
                console.error('Failed to update list name:', error);
                Alert.alert('Error', error.message || 'Failed to update list name');
              }
            }
          }
        }
      ],
      'plain-text',
      shoppingList?.name
    );
  };

  const handleShareList = async () => {
    try {
      const itemsList = items.map(item => 
        `- ${item.ingredient}: ${item.quantity} ${item.unit}`
      ).join('\n');
      
      const message = `Shopping List: ${shoppingList?.name || 'Shopping List'}\n` +
                     `Supplier: ${shoppingList?.supplier || 'General'}\n` +
                     `Items (${items.length}):\n\n${itemsList}`;

      await Share.share({
        message: message,
        title: `Shopping List: ${shoppingList?.name || 'Shopping List'}`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Failed to share list');
    }
  };

  const handleSubmitOrder = () => {
    if (items.length === 0) {
      Alert.alert('Empty List', 'Add items before submitting order');
      return;
    }

    Alert.alert(
      'Submit Order',
      `Submit this shopping list to ${shoppingList?.supplier || 'General'}?\n\nThis will send an email with ${items?.length || 0} items.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Submit', 
          onPress: async () => {
            try {
              // TODO: Implement actual API call
              console.log('Submitting order:', { listId, items });
              Alert.alert('Success', 'Order submitted successfully!\n\nSupplier will be notified via email.');
            } catch (error) {
              Alert.alert('Error', 'Failed to submit order. Please try again.');
            }
          }
        }
      ]
    );
  };

  if (!shoppingList) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Shopping List</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>{shoppingList?.name || 'Shopping List'}</Text>
        <Pressable onPress={handleEditList}>
          <Ionicons name="create-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* List Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="business" size={20} color={COLORS.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Supplier</Text>
              <Text style={styles.infoValue}>{shoppingList?.supplier || 'General'}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="list" size={20} color={COLORS.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Items</Text>
              <Text style={styles.infoValue}>{items?.length || 0} items</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Status</Text>
              <Text style={[styles.infoValue, styles.statusText]}>
                {shoppingList?.status ? (shoppingList.status.charAt(0).toUpperCase() + shoppingList.status.slice(1)) : 'Draft'}
              </Text>
            </View>
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Items by supplier ({items.length})</Text>
            <View style={styles.sectionActions}>
              <Pressable 
                style={styles.iconButton}
                onPress={() => router.push({
                  pathname: '/barcode-scanner',
                  params: { mode: 'add', list_id: listId }
                })}
              >
                <Ionicons name="barcode-outline" size={20} color={COLORS.primary} />
              </Pressable>
              <Pressable 
                style={styles.iconButton}
                onPress={() => setShowAddModal(true)}
              >
                <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              </Pressable>
            </View>
          </View>
          
          {items.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cart-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No items yet</Text>
              <Text style={styles.emptySubtext}>
                Scan barcodes or manually add items
              </Text>
            </View>
          ) : (
            <View style={styles.itemsList}>
              {supplierGroups.map((group) => (
                <View key={group.supplierId ?? `group-${group.supplierName.toLowerCase()}`} style={styles.supplierGroupCard}>
                  <View style={styles.supplierGroupHeader}>
                    <Text style={styles.supplierGroupTitle}>{group.supplierName}</Text>
                    <Text style={styles.supplierGroupCount}>{group.items.length} item{group.items.length === 1 ? '' : 's'}</Text>
                  </View>
                  {group.items.map((item) => {
                    const index = items.findIndex((x) => x.id === item.id);
                    if (index < 0) return null;
                    return (
                      <View key={item.id ?? `item-${index}`} style={styles.itemCard}>
                        <Pressable 
                          style={styles.itemCheckbox}
                          onPress={() => toggleItemChecked(index)}
                        >
                          <Ionicons 
                            name={item.checked ? "checkbox" : "square-outline"} 
                            size={24} 
                            color={item.checked ? COLORS.primary : COLORS.textMuted} 
                          />
                        </Pressable>
                        <View style={styles.itemInfo}>
                          <Text style={[
                            styles.itemIngredient,
                            item.checked && styles.itemChecked
                          ]}>
                            {item.ingredient}
                          </Text>
                          <Text style={styles.itemQuantity}>
                            {item.quantity} {item.unit}
                          </Text>
                        </View>
                        <Pressable 
                          style={styles.itemEditButton}
                          onPress={() => handleEditItem(index)}
                        >
                          <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
                        </Pressable>
                        <Pressable 
                          style={styles.itemDeleteButton}
                          onPress={() => handleRemoveItem(index)}
                        >
                          <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Add/Edit Item Modal */}
        <Modal
          visible={showAddModal}
          transparent={true}
          animationType="slide"
          onRequestClose={closeModal}
        >
          <Pressable 
            style={styles.modalOverlay}
            onPress={closeModal}
          >
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingIndex !== null ? 'Edit Item' : 'Add Item'}
                </Text>
                <Pressable onPress={closeModal}>
                  <Ionicons name="close" size={24} color={COLORS.foreground} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalBodyScroll}
                contentContainerStyle={styles.modalBody}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={true}
              >
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Ingredient *</Text>
                  <Pressable
                    style={styles.input}
                    onPress={() => setShowIngredientPicker(!showIngredientPicker)}
                  >
                    <Text style={itemIngredient ? styles.inputText : styles.placeholderText}>
                      {itemIngredient || 'Select ingredient...'}
                    </Text>
                  </Pressable>
                  
                  {showIngredientPicker && (
                    <View style={styles.ingredientPicker}>
                      <TextInput
                        style={styles.searchInput}
                        placeholder="Search ingredients..."
                        placeholderTextColor={COLORS.textMuted}
                        value={ingredientSearch}
                        onChangeText={setIngredientSearch}
                        autoFocus
                      />
                      <ScrollView style={styles.ingredientList} nestedScrollEnabled>
                        {availableIngredients
                          .filter(ing => 
                            ing?.name?.toLowerCase().includes(ingredientSearch.toLowerCase())
                          )
                          .slice(0, 10)
                          .map((ing, index) => (
                            <Pressable
                              key={ing.id || index}
                              style={styles.ingredientOption}
                              onPress={() => {
                                setItemIngredient(ing.name);
                                setItemUnit(ing.preferred_unit || '');
                                setSelectedProductId(ing.id != null ? String(ing.id) : null);
                                setShowIngredientPicker(false);
                                setIngredientSearch('');
                              }}
                            >
                              <Text style={styles.ingredientOptionText}>{ing.name}</Text>
                              <Text style={styles.ingredientOptionUnit}>{ing.preferred_unit}</Text>
                            </Pressable>
                          ))}
                        
                        {availableIngredients.filter(ing => 
                          ing?.name?.toLowerCase().includes(ingredientSearch.toLowerCase())
                        ).length === 0 && (
                          <Text style={styles.noResults}>No ingredients found</Text>
                        )}
                      </ScrollView>
                      
                      {ingredientSearch.length > 0 && (
                        <Pressable
                          style={styles.customIngredientButton}
                          onPress={() => {
                            setItemIngredient(ingredientSearch);
                            setShowIngredientPicker(false);
                            setIngredientSearch('');
                          }}
                        >
                          <Text style={styles.customIngredientText}>
                            Use custom: "{ingredientSearch}"
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  )}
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
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={[styles.inputContainer, styles.flex1]}>
                    <Text style={styles.label}>Unit</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="kg, pcs"
                      placeholderTextColor={COLORS.textMuted}
                      value={itemUnit}
                      onChangeText={setItemUnit}
                    />
                  </View>
                </View>

                {/* Variant Info (for items not in supplier DB) */}
                <Pressable 
                  style={styles.checkboxRow}
                  onPress={() => setItemNotInSupplierDB(!itemNotInSupplierDB)}
                >
                  <Ionicons 
                    name={itemNotInSupplierDB ? "checkbox" : "square-outline"} 
                    size={24} 
                    color={itemNotInSupplierDB ? COLORS.primary : COLORS.textMuted} 
                  />
                  <Text style={styles.checkboxLabel}>Item not in supplier database</Text>
                </Pressable>

                {itemNotInSupplierDB && (
                  <View style={styles.variantSection}>
                    <Text style={styles.variantTitle}>Product Details</Text>
                    <View style={styles.row}>
                      <View style={[styles.inputContainer, styles.flex1]}>
                        <Text style={styles.label}>Size/Volume</Text>
                        <TextInput
                          style={styles.input}
                          placeholder="500ml, 1kg, etc."
                          placeholderTextColor={COLORS.textMuted}
                          value={itemSize}
                          onChangeText={setItemSize}
                        />
                      </View>
                      <View style={[styles.inputContainer, styles.flex1]}>
                        <Text style={styles.label}>Price</Text>
                        <TextInput
                          style={styles.input}
                          placeholder="€12.50"
                          placeholderTextColor={COLORS.textMuted}
                          value={itemPrice}
                          onChangeText={setItemPrice}
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                    <Text style={styles.helpText}>
                      This info will be sent to supplier for approval
                    </Text>
                  </View>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <Pressable
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={closeModal}
                >
                  <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalButton, styles.modalButtonPrimary, saving && styles.modalButtonDisabled]}
                  onPress={handleAddItem}
                  disabled={saving}
                >
                  <Text style={styles.modalButtonTextPrimary}>
                    {saving ? 'Saving...' : editingIndex !== null ? 'Update' : 'Add'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Modal>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable 
            style={styles.actionButton}
            onPress={handleSubmitOrder}
          >
            <Ionicons name="send" size={20} color={COLORS.background} />
            <Text style={styles.actionButtonText}>Submit Order</Text>
          </Pressable>
          <Pressable 
            style={[styles.actionButton, styles.secondaryAction]}
            onPress={handleShareList}
          >
            <Ionicons name="share-social" size={20} color={COLORS.primary} />
            <Text style={[styles.actionButtonText, { color: COLORS.primary }]}>Share List</Text>
          </Pressable>
        </View>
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
  },
  infoCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
    gap: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  statusText: {
    textTransform: 'capitalize',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  sectionActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  itemsList: {
    gap: 8,
  },
  supplierGroupCard: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  supplierGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  supplierGroupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  supplierGroupCount: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemCheckbox: {
    padding: 4,
  },
  itemInfo: {
    flex: 1,
  },
  itemIngredient: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  itemChecked: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  itemQuantity: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemEditButton: {
    padding: 8,
  },
  itemDeleteButton: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: 48,
    paddingHorizontal: 16,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderRadius: 24,
    height: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  modalBodyScroll: {
    flex: 1,
  },
  modalBody: {
    padding: 24,
    gap: 16,
    paddingBottom: 32,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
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
  inputText: {
    fontSize: 16,
    color: COLORS.foreground,
  },
  placeholderText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  ingredientPicker: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginTop: 8,
    maxHeight: 300,
  },
  searchInput: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.foreground,
  },
  ingredientList: {
    maxHeight: 200,
  },
  ingredientOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  ingredientOptionText: {
    fontSize: 16,
    color: COLORS.foreground,
  },
  ingredientOptionUnit: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  noResults: {
    padding: 20,
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 14,
  },
  customIngredientButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.primary + '10',
  },
  customIngredientText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  checkboxLabel: {
    fontSize: 14,
    color: COLORS.foreground,
  },
  variantSection: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 12,
  },
  variantTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalButtonPrimary: {
    backgroundColor: COLORS.primary,
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },
  modalButtonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
  actionsSection: {
    gap: 12,
    paddingBottom: 40,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  secondaryAction: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
});

