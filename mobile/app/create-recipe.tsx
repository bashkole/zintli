import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';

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
  
  const yieldUnits = ['portions', 'pcs', 'servings', 'kg', 'g', 'l', 'ml', 'units'];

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
        name: recipeName,
        description,
        yield: {
          quantity: parseFloat(yieldQuantity),
          unit: yieldUnit,
          equivalents: validEquivalents.map(eq => ({
            quantity: parseFloat(eq.quantity),
            unit: eq.unit,
          })),
        },
        prep_time: parseInt(prepTime || '0'),
        cook_time: parseInt(cookTime || '0'),
        ingredients: [], // Empty for now, can be added in edit screen
        instructions: [],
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
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <Pressable style={styles.addButton}>
            <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            <Text style={styles.addButtonText}>Add Ingredient</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Pressable style={styles.addButton}>
            <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            <Text style={styles.addButtonText}>Add Step</Text>
          </Pressable>
        </View>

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

