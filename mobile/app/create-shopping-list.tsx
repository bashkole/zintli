import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';

interface ShoppingItem {
  ingredient: string;
  quantity: string;
  unit: string;
}

export default function CreateShoppingListScreen() {
  const router = useRouter();
  const [listName, setListName] = useState('');
  const [supplier, setSupplier] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [showAddItem, setShowAddItem] = useState(false);
  const [itemIngredient, setItemIngredient] = useState('');
  const [itemQuantity, setItemQuantity] = useState('');
  const [itemUnit, setItemUnit] = useState('');

  const addItem = () => {
    if (!itemIngredient.trim() || !itemQuantity) {
      Alert.alert('Validation Error', 'Ingredient and quantity are required');
      return;
    }

    const newItem: ShoppingItem = {
      ingredient: itemIngredient,
      quantity: itemQuantity,
      unit: itemUnit || 'units',
    };

    setItems([...items, newItem]);
    setItemIngredient('');
    setItemQuantity('');
    setItemUnit('');
    setShowAddItem(false);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!listName.trim()) {
      Alert.alert('Validation Error', 'List name is required');
      return;
    }
    
    console.log('Creating shopping list:', {
      name: listName,
      supplier: supplier || 'General',
      notes,
    });
    
    Alert.alert(
      'Shopping List Created!',
      `"${listName}" has been created successfully`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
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

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>List Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Weekly Supplier Order"
            placeholderTextColor={COLORS.textMuted}
            value={listName}
            onChangeText={setListName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Supplier</Text>
          <TextInput
            style={styles.input}
            placeholder="Fresh Foods Co."
            placeholderTextColor={COLORS.textMuted}
            value={supplier}
            onChangeText={setSupplier}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Delivery instructions..."
            placeholderTextColor={COLORS.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items ({items.length})</Text>
          
          {items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemIngredient}>{item.ingredient}</Text>
                <Text style={styles.itemQuantity}>{item.quantity} {item.unit}</Text>
              </View>
              <Pressable onPress={() => removeItem(index)}>
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </Pressable>
            </View>
          ))}
          
          {showAddItem ? (
            <View style={styles.addItemForm}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Ingredient *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Eggs, Flour, etc."
                  placeholderTextColor={COLORS.textMuted}
                  value={itemIngredient}
                  onChangeText={setItemIngredient}
                  autoFocus
                />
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
                  <Text style={styles.label}>Unit</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="kg, pcs, etc."
                    placeholderTextColor={COLORS.textMuted}
                    value={itemUnit}
                    onChangeText={setItemUnit}
                  />
                </View>
              </View>
              <View style={styles.itemButtonRow}>
                <Pressable style={styles.addItemButton} onPress={addItem}>
                  <Text style={styles.addItemButtonText}>Add Item</Text>
                </Pressable>
                <Pressable style={styles.cancelItemButton} onPress={() => setShowAddItem(false)}>
                  <Text style={styles.cancelItemButtonText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable style={styles.addButton} onPress={() => setShowAddItem(true)}>
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
              <Text style={styles.addButtonText}>Add Item</Text>
            </Pressable>
          )}
        </View>

        <Pressable style={styles.saveButton} onPress={handleCreate}>
          <Text style={styles.saveButtonText}>Create Shopping List</Text>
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
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemInfo: {
    flex: 1,
  },
  itemIngredient: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  itemQuantity: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  addItemForm: {
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  itemButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addItemButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addItemButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelItemButton: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelItemButtonText: {
    color: COLORS.foreground,
    fontSize: 14,
    fontWeight: '600',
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

