import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';

export default function RecipeDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recipeId = params.id;

  // Mock data - will be loaded from backend
  const recipe = {
    id: recipeId,
    name: 'Margherita Pizza',
    description: 'Classic Italian pizza with fresh mozzarella and basil',
    yield: {
      quantity: 4,
      unit: 'portions',
      equivalents: [
        { quantity: 1, unit: 'pizza' },
        { quantity: 800, unit: 'g' },
      ],
    },
    prep_time: 30,
    cook_time: 15,
    ingredients: [
      { name: 'Pizza Dough', quantity: 400, unit: 'g' },
      { name: 'Tomato Sauce', quantity: 200, unit: 'g' },
      { name: 'Mozzarella', quantity: 250, unit: 'g' },
      { name: 'Fresh Basil', quantity: 10, unit: 'leaves' },
      { name: 'Olive Oil', quantity: 30, unit: 'ml' },
    ],
    nutritional_values: {
      per_serving: {
        calories: 285,
        protein: 12.5,
        carbs: 38.0,
        fat: 8.5,
        fiber: 2.5,
        sodium: 620,
      },
      total: {
        calories: 1140,
        protein: 50.0,
        carbs: 152.0,
        fat: 34.0,
        fiber: 10.0,
        sodium: 2480,
      }
    },
    instructions: [
      'Preheat oven to 250°C (482°F)',
      'Roll out pizza dough into a circle',
      'Spread tomato sauce evenly',
      'Add mozzarella cheese',
      'Bake for 12-15 minutes until crust is golden',
      'Top with fresh basil and olive oil',
      'Serve hot',
    ],
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Recipe</Text>
        <Pressable onPress={() => router.push({
          pathname: '/edit-recipe',
          params: { id: recipeId }
        })}>
          <Ionicons name="create-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {/* Recipe Header */}
        <View style={styles.recipeHeader}>
          <Text style={styles.recipeName}>{recipe.name}</Text>
          <Text style={styles.recipeDescription}>{recipe.description}</Text>
        </View>

        {/* Yield Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="restaurant" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Yield</Text>
          </View>
          <View style={styles.yieldCard}>
            <Text style={styles.yieldMain}>
              {recipe.yield.quantity} {recipe.yield.unit}
            </Text>
            {recipe.yield.equivalents.map((eq, index) => (
              <Text key={index} style={styles.yieldEquivalent}>
                = {eq.quantity} {eq.unit}
              </Text>
            ))}
          </View>
        </View>

        {/* Times */}
        <View style={styles.timesRow}>
          <View style={styles.timeCard}>
            <Ionicons name="time" size={20} color={COLORS.accent} />
            <Text style={styles.timeValue}>{recipe.prep_time} min</Text>
            <Text style={styles.timeLabel}>Prep Time</Text>
          </View>
          <View style={styles.timeCard}>
            <Ionicons name="flame" size={20} color={COLORS.primary} />
            <Text style={styles.timeValue}>{recipe.cook_time} min</Text>
            <Text style={styles.timeLabel}>Cook Time</Text>
          </View>
          <View style={styles.timeCard}>
            <Ionicons name="alarm" size={20} color={COLORS.accent} />
            <Text style={styles.timeValue}>{recipe.prep_time + recipe.cook_time} min</Text>
            <Text style={styles.timeLabel}>Total</Text>
          </View>
        </View>

        {/* Ingredients */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="nutrition" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Ingredients</Text>
          </View>
          {recipe.ingredients.map((ingredient, index) => (
            <View key={index} style={styles.ingredientRow}>
              <View style={styles.ingredientBullet} />
              <Text style={styles.ingredientText}>
                {ingredient.quantity} {ingredient.unit} {ingredient.name}
              </Text>
            </View>
          ))}
        </View>

        {/* Nutritional Values */}
        {recipe.nutritional_values && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="fitness" size={20} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>Nutritional Information</Text>
            </View>
            
            <View style={styles.nutritionCard}>
              <Text style={styles.nutritionTitle}>Per Serving</Text>
              <View style={styles.nutritionGrid}>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.calories}</Text>
                  <Text style={styles.nutritionLabel}>Calories</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.protein}g</Text>
                  <Text style={styles.nutritionLabel}>Protein</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.carbs}g</Text>
                  <Text style={styles.nutritionLabel}>Carbs</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.fat}g</Text>
                  <Text style={styles.nutritionLabel}>Fat</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.fiber}g</Text>
                  <Text style={styles.nutritionLabel}>Fiber</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.per_serving.sodium}mg</Text>
                  <Text style={styles.nutritionLabel}>Sodium</Text>
                </View>
              </View>
              
              <View style={styles.nutritionDivider} />
              
              <Text style={styles.nutritionTitle}>Total Recipe ({recipe.yield.quantity} servings)</Text>
              <View style={styles.nutritionGrid}>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.calories}</Text>
                  <Text style={styles.nutritionLabel}>Calories</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.protein}g</Text>
                  <Text style={styles.nutritionLabel}>Protein</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.carbs}g</Text>
                  <Text style={styles.nutritionLabel}>Carbs</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.fat}g</Text>
                  <Text style={styles.nutritionLabel}>Fat</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.fiber}g</Text>
                  <Text style={styles.nutritionLabel}>Fiber</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{recipe.nutritional_values.total.sodium}mg</Text>
                  <Text style={styles.nutritionLabel}>Sodium</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Instructions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="list" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Instructions</Text>
          </View>
          {recipe.instructions.map((step, index) => (
            <View key={index} style={styles.instructionStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.instructionText}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable style={styles.actionButton}>
            <Ionicons name="cart" size={20} color={COLORS.background} />
            <Text style={styles.actionButtonText}>Add to Shopping List</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, styles.secondaryAction]}>
            <Ionicons name="share-social" size={20} color={COLORS.primary} />
            <Text style={[styles.actionButtonText, { color: COLORS.primary }]}>Share Recipe</Text>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  recipeHeader: {
    marginBottom: 24,
  },
  recipeName: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  recipeDescription: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  yieldCard: {
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  yieldMain: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 8,
  },
  yieldEquivalent: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginLeft: 16,
  },
  timesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  timeCard: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  timeLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
  },
  ingredientBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 8,
  },
  ingredientText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
    lineHeight: 22,
  },
  instructionStep: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.background,
  },
  instructionText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
    lineHeight: 24,
  },
  actionsSection: {
    gap: 12,
    paddingTop: 8,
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
  nutritionCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  nutritionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  nutritionItem: {
    width: '30%',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  nutritionValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nutritionLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  nutritionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  pullHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    paddingVertical: 20,
  },
});

