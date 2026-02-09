import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function RecipeDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recipeId = String(params.id ?? '');
  const [recipe, setRecipe] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!recipeId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [r, prods] = await Promise.all([
          backendService.getRecipe(recipeId),
          backendService.getIngredients(),
        ]);
        setRecipe(r ?? null);
        setProducts(Array.isArray(prods) ? prods : []);
      } catch (e) {
        setRecipe(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [recipeId]);

  const productById = Object.fromEntries(
    products.map((p: any) => [String(p.id ?? p.pk), p])
  );

  const servings = recipe?.servings ?? recipe?.yield?.quantity ?? 1;
  const yieldUnit = recipe?.yield?.unit ?? 'servings';
  const prepTime = recipe?.prepTime ?? recipe?.prep_time ?? 0;
  const cookTime = recipe?.cookTime ?? recipe?.cook_time ?? 0;
  const instructions = Array.isArray(recipe?.instructions) ? recipe.instructions : [];
  const ingredients = Array.isArray(recipe?.ingredients) ? recipe.ingredients : [];

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading recipe...</Text>
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.loadingText}>Recipe not found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: COLORS.primary }}>Go back</Text>
        </Pressable>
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
        <Text style={styles.headerTitle}>Recipe</Text>
        <Pressable onPress={() => router.push({
          pathname: '/edit-recipe',
          params: { id: recipeId }
        })}>
          <Ionicons name="create-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.recipeHeader}>
          <Text style={styles.recipeName}>{recipe.name}</Text>
          {recipe.description ? (
            <Text style={styles.recipeDescription}>{recipe.description}</Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="restaurant" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Yield</Text>
          </View>
          <View style={styles.yieldCard}>
            <Text style={styles.yieldMain}>
              {servings} {yieldUnit}
            </Text>
          </View>
        </View>

        {(prepTime > 0 || cookTime > 0) && (
          <View style={styles.timesRow}>
            {prepTime > 0 && (
              <View style={styles.timeCard}>
                <Ionicons name="time" size={20} color={COLORS.accent} />
                <Text style={styles.timeValue}>{prepTime} min</Text>
                <Text style={styles.timeLabel}>Prep Time</Text>
              </View>
            )}
            {cookTime > 0 && (
              <View style={styles.timeCard}>
                <Ionicons name="flame" size={20} color={COLORS.primary} />
                <Text style={styles.timeValue}>{cookTime} min</Text>
                <Text style={styles.timeLabel}>Cook Time</Text>
              </View>
            )}
            {(prepTime > 0 || cookTime > 0) && (
              <View style={styles.timeCard}>
                <Ionicons name="alarm" size={20} color={COLORS.accent} />
                <Text style={styles.timeValue}>{prepTime + cookTime} min</Text>
                <Text style={styles.timeLabel}>Total</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="nutrition" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Ingredients</Text>
          </View>
          {ingredients.map((ing: any, index: number) => {
            const pid = String(ing.productId ?? ing.product_id ?? '');
            const prod = productById[pid];
            const name = prod?.name ?? ing.name ?? `Ingredient ${index + 1}`;
            const qty = ing.quantity ?? 0;
            const unit = ing.unit ?? 'unit';
            return (
              <View key={index} style={styles.ingredientRow}>
                <View style={styles.ingredientBullet} />
                <Text style={styles.ingredientText}>
                  {qty} {unit} {name}
                </Text>
              </View>
            );
          })}
        </View>

        {instructions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="list" size={20} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>Instructions</Text>
            </View>
            {instructions.map((step: string | { text?: string }, index: number) => {
              const text = typeof step === 'string' ? step : (step?.text ?? '');
              return (
                <View key={index} style={styles.instructionStep}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.instructionText}>{text}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.actionsSection}>
          <Pressable
            style={styles.actionButton}
            onPress={() => router.push({
              pathname: '/add-recipe-to-shopping',
              params: { recipeId },
            })}
          >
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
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
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 80,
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

