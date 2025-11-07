import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';

export default function EditRecipeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recipeId = parseInt(params.id as string);
  
  const [recipeName, setRecipeName] = useState('');
  const [description, setDescription] = useState('');
  const [yieldQuantity, setYieldQuantity] = useState('');
  const [yieldUnit, setYieldUnit] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');

  useEffect(() => {
    loadRecipe();
  }, []);

  const loadRecipe = async () => {
    const recipe = await backendService.getRecipe(recipeId);
    
    if (recipe) {
      setRecipeName(recipe.name);
      setDescription(recipe.description || '');
      setYieldQuantity(recipe.yield.quantity.toString());
      setYieldUnit(recipe.yield.unit);
      setPrepTime(recipe.prep_time?.toString() || '');
      setCookTime(recipe.cook_time?.toString() || '');
    }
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
        yield: {
          quantity: parseFloat(yieldQuantity),
          unit: yieldUnit,
        },
        prep_time: prepTime ? parseInt(prepTime) : undefined,
        cook_time: cookTime ? parseInt(cookTime) : undefined,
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

