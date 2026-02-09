import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import React from 'react';
import { navigationEmitter } from '../../src/utils/navigation';

export default function RecipesScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecipes();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadRecipes();
    }, [])
  );

  const loadRecipes = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping recipe load');
      return;
    }

    setLoading(true);
    try {
      console.log('📖 Loading recipes...');
      const backendService = await import('../../src/services/backend');
      const allRecipes = await backendService.default.getRecipes();
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        setLoading(false);
        return;
      }
      
      console.log('📦 Loaded recipes:', allRecipes?.length || 0);
      // Ensure recipes is always an array
      setRecipes(Array.isArray(allRecipes) ? allRecipes : []);
    } catch (error: any) {
      // Check if redirect is in progress
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping recipe load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load recipes:', error);
      setRecipes([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecipes();
    setRefreshing(false);
  };

  // Filter recipes by search query (with safety check)
  const filteredRecipes = (recipes || []).filter((recipe) => {
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    const name = recipe?.name?.toLowerCase() || '';
    const description = recipe?.description?.toLowerCase() || '';
    
    return name.includes(query) || description.includes(query);
  });
  
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Recipes</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/create-recipe')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </Pressable>
      </View>
      
      <OfflineBanner />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
        />}
        >
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search recipes..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        {searchQuery.length > 0 && (
          <Text style={styles.searchResults}>
            Found {filteredRecipes.length} recipe{filteredRecipes.length !== 1 ? 's' : ''}
          </Text>
        )}

        <Text style={styles.sectionTitle}>Recent Recipes</Text>

        {loading ? (
          <View style={{ gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} height={100} />
            ))}
          </View>
        ) : (
          <>
            {filteredRecipes.map((recipe) => (
              <Pressable
                key={recipe.id}
                style={styles.recipeCard}
                onPress={() => router.push({
                  pathname: '/recipe-detail',
                  params: { id: String(recipe.id) }
                })}
              >
                <View style={styles.recipeHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recipeName}>{recipe.name || 'Untitled Recipe'}</Text>
                    <Text style={styles.recipeInfo}>
                      {recipe.servings ?? recipe.yield?.quantity ?? 1} servings
                      {(recipe.prep_time ?? recipe.cook_time) ? ` • ${(recipe.prep_time || 0) + (recipe.cook_time || 0)} min` : ''}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} style={{ marginLeft: 8 }} />
                </View>
                {recipe.tags && recipe.tags.length > 0 && (
                  <View style={styles.recipeTags}>
                    {recipe.tags.slice(0, 3).map((tag: string, i: number) => (
                      <View key={i} style={styles.tag}>
                        <Text style={styles.tagText}>{typeof tag === 'string' ? tag : (tag as any)?.name ?? ''}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            ))}

        {/* Empty State */}
        {searchQuery.length > 0 && filteredRecipes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No recipes found</Text>
            <Text style={styles.emptySubtext}>
              Try a different search term
            </Text>
            <Pressable 
              style={styles.emptyButton}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.emptyButtonText}>Clear Search</Text>
            </Pressable>
          </View>
        ) : recipes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No recipes yet</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to create your first recipe
            </Text>
          </View>
        ) : null}
          </>
        )}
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
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
  },
  searchResults: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 8,
    marginBottom: 8,
  },
  recipeCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  recipeName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  recipeInfo: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  costBadge: {
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  costText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.background,
  },
  recipeTags: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    backgroundColor: COLORS.background,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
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
});

