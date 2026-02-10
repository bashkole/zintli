import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SUPPLIER_COLORS } from '../../src/constants/supplierColors';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import React, { useState, useEffect } from 'react';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { navigationEmitter } from '../../src/utils/navigation';

export default function IngredientsScreen() {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');

  useEffect(() => {
    loadIngredients();
  }, []);

  // Reload data when screen comes into focus
  // Reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadIngredients();
    }, [])
  );

  const loadIngredients = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping ingredient load');
      return;
    }

    setLoading(true);
    try {
      console.log('🥬 Loading ingredients from database...');
      const allIngredients = await backendService.getIngredients();
      console.log('📦 Loaded ingredients:', allIngredients?.length || 0);
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        setLoading(false);
        return;
      }
      
      // Log first ingredient in detail to see structure
      if (allIngredients && allIngredients.length > 0) {
        console.log('📦 First ingredient sample:', JSON.stringify(allIngredients[0], null, 2));
        console.log('📦 Has supplier?', !!allIngredients[0].supplier);
        console.log('📦 Supplier details:', allIngredients[0].supplier);
      }
      
      // Ensure ingredients is always an array
      const finalIngredients = Array.isArray(allIngredients) ? allIngredients : [];
      setIngredients(finalIngredients);
      
      console.log('📊 Final ingredients count:', finalIngredients.length);
      console.log('📊 Ingredient names:', finalIngredients.map(i => i?.name).filter(Boolean));
      
      if (finalIngredients.length === 0) {
        console.warn('⚠️ WARNING: No ingredients to display!');
        console.warn('⚠️ Raw allIngredients length:', allIngredients?.length || 0);
        console.warn('⚠️ Raw allIngredients type:', typeof allIngredients);
        console.warn('⚠️ Raw allIngredients:', JSON.stringify(allIngredients, null, 2));
      }
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping ingredient load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load ingredients:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      setIngredients([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Clear cache immediately for instant refresh
    try {
      console.log('🔄 Clearing cache and refreshing ingredients...');
      // Force clear cache before loading
      await backendService.clearCache();
      await loadIngredients();
    } catch (error) {
      console.error('❌ Refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Filter ingredients by search query (with safety check)
  const searchFiltered = (ingredients || []).filter((ingredient) => {
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    const name = ingredient?.name?.toLowerCase() || '';
    const category = ingredient?.category?.toLowerCase() || '';
    const supplier = ingredient?.supplier?.name?.toLowerCase() || '';
    
    return name.includes(query) || 
           category.includes(query) || 
           supplier.includes(query);
  });

  // Filter by category (with safety check)
  const categoryFiltered = (searchFiltered || []).filter((ingredient) => {
    if (selectedFilter === 'all') return true;
    return ingredient?.category?.toLowerCase() === selectedFilter;
  });

  // Filter by country (with safety check)
  const filteredIngredients = categoryFiltered.filter((ingredient) => {
    if (selectedCountry === 'all') return true;
    return ingredient?.supplier?.country?.toLowerCase() === selectedCountry.toLowerCase();
  });

  // Get unique countries for filter
  const availableCountries = Array.from(
    new Set(ingredients.map(i => i?.supplier?.country).filter(Boolean))
  ).sort();

  // Calculate category counts (with safety check)
  const categoryCounts = {
    all: (ingredients || []).length,
    vegetables: (ingredients || []).filter(i => i?.category?.toLowerCase() === 'vegetables').length,
    meat: (ingredients || []).filter(i => i?.category?.toLowerCase() === 'meat').length,
    dairy: (ingredients || []).filter(i => i?.category?.toLowerCase() === 'dairy').length,
    grains: (ingredients || []).filter(i => i?.category?.toLowerCase() === 'grains').length,
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ingredients</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/create-ingredient')}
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
          />
        }
      >
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search ingredients..."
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
            Found {filteredIngredients.length} ingredient{filteredIngredients.length !== 1 ? 's' : ''}
          </Text>
        )}

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          <View style={styles.filterRow}>
            <Pressable 
              style={[styles.filterButton, selectedFilter !== 'all' && styles.filterButtonInactive]}
              onPress={() => setSelectedFilter('all')}
            >
              <Text style={[styles.filterText, selectedFilter !== 'all' && styles.filterTextInactive]}>
                All ({categoryCounts.all})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter !== 'vegetables' && styles.filterButtonInactive]}
              onPress={() => setSelectedFilter('vegetables')}
            >
              <Text style={[styles.filterText, selectedFilter !== 'vegetables' && styles.filterTextInactive]}>
                Vegetables ({categoryCounts.vegetables})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter !== 'meat' && styles.filterButtonInactive]}
              onPress={() => setSelectedFilter('meat')}
            >
              <Text style={[styles.filterText, selectedFilter !== 'meat' && styles.filterTextInactive]}>
                Meat ({categoryCounts.meat})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter !== 'dairy' && styles.filterButtonInactive]}
              onPress={() => setSelectedFilter('dairy')}
            >
              <Text style={[styles.filterText, selectedFilter !== 'dairy' && styles.filterTextInactive]}>
                Dairy ({categoryCounts.dairy})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterButton, selectedFilter !== 'grains' && styles.filterButtonInactive]}
              onPress={() => setSelectedFilter('grains')}
            >
              <Text style={[styles.filterText, selectedFilter !== 'grains' && styles.filterTextInactive]}>
                Grains ({categoryCounts.grains})
              </Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Country Filter */}
        {availableCountries.length > 0 && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScrollContent}
            style={styles.countryFilterContainer}
          >
            <View style={styles.filterRow}>
              <Pressable 
                style={[styles.filterButton, selectedCountry !== 'all' && styles.filterButtonInactive]}
                onPress={() => setSelectedCountry('all')}
              >
                <Text style={[styles.filterText, selectedCountry !== 'all' && styles.filterTextInactive]}>
                  All Countries ({ingredients.length})
                </Text>
              </Pressable>
              {availableCountries.map((country) => (
                <Pressable 
                  key={country}
                  style={[styles.filterButton, selectedCountry !== country && styles.filterButtonInactive]}
                  onPress={() => setSelectedCountry(country)}
                >
                  <Text style={[styles.filterText, selectedCountry !== country && styles.filterTextInactive]}>
                    {country} ({ingredients.filter(i => i?.supplier?.country === country).length})
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}

        <Text style={styles.sectionTitle}>Your Ingredients</Text>

        {loading ? (
          <View style={styles.ingredientsList}>
            {[1, 2, 3, 4, 5].map((i) => (
              <SkeletonCard key={i} height={80} style={{ marginBottom: 12 }} />
            ))}
          </View>
        ) : filteredIngredients.length > 0 ? (
          <View style={styles.ingredientsList}>
            {filteredIngredients.map((ingredient) => (
              <Pressable 
                key={ingredient.id} 
                style={styles.ingredientCard}
                onPress={() => router.push({
                  pathname: '/edit-ingredient',
                  params: { id: ingredient.id }
                })}
              >
                <View style={styles.ingredientHeader}>
                  <View style={styles.ingredientIconBadge}>
                    <Ionicons 
                      name={ingredient.nutritional_values ? "nutrition" : "nutrition-outline"} 
                      size={22} 
                      color={ingredient.nutritional_values ? COLORS.primary : COLORS.textMuted} 
                    />
                  </View>
                  <View style={styles.ingredientMainInfo}>
                    <View style={styles.ingredientNameRow}>
                      <Text style={styles.ingredientName}>{ingredient.name}</Text>
                      {!ingredient.supplier && (
                        <View style={styles.strandedBadge} accessibilityLabel="Supplier stranded">
                          <Ionicons name="help-circle" size={18} color={COLORS.textMuted} />
                        </View>
                      )}
                    </View>
                    <Text style={styles.ingredientMeta}>
                      {ingredient.category} • {ingredient.preferred_unit}
                    </Text>
                  </View>
                  <View style={styles.ingredientCostBadge}>
                    {ingredient.supplier ? (
                      <>
                        <Text style={styles.costValue}>
                          ${(ingredient.supplier.unit_cost ?? 0).toFixed(2)}
                        </Text>
                        <Text style={styles.costUnit}>/{ingredient.preferred_unit}</Text>
                      </>
                    ) : (
                      <Text style={styles.noCost}>No cost</Text>
                    )}
                  </View>
                  <View style={styles.chevronColumn}>
                    {ingredient.supplier && (
                      <View
                        style={[
                          styles.supplierColorBadge,
                          { backgroundColor: ingredient.supplier.color || SUPPLIER_COLORS[0] },
                        ]}
                      />
                    )}
                    <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
                  </View>
                </View>
                {ingredient.supplier && (
                  <View style={styles.ingredientFooter}>
                    <Ionicons name="business-outline" size={12} color={COLORS.textMuted} />
                    <Text style={styles.supplierName}>{ingredient.supplier.name}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        ) : searchQuery.length > 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No ingredients found</Text>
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
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="leaf-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No ingredients yet</Text>
            <Text style={styles.emptySubtext}>
              Add ingredients to track nutrition and costs
            </Text>
            <Pressable 
              style={styles.emptyButton}
              onPress={() => router.push('/create-ingredient')}
            >
              <Ionicons name="add-circle" size={20} color={COLORS.foreground} />
              <Text style={styles.emptyButtonText}>Add First Ingredient</Text>
            </Pressable>
          </View>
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
  filterScrollContent: {
    paddingRight: 24,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  filterButtonInactive: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.background,
  },
  filterTextInactive: {
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 8,
  },
  ingredientsList: {
    gap: 12,
  },
  ingredientCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  ingredientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ingredientIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingredientMainInfo: {
    flex: 1,
    gap: 4,
  },
  ingredientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  strandedBadge: {
    opacity: 0.9,
  },
  ingredientName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  ingredientMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  ingredientCostBadge: {
    alignItems: 'flex-end',
    gap: 2,
  },
  chevronColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  supplierColorBadge: {
    width: 15,
    height: 15,
    borderRadius: 8,
  },
  costValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.accent,
  },
  costUnit: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  noCost: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  ingredientFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  supplierName: {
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
  countryFilterContainer: {
    marginTop: 8,
    marginBottom: 16,
  },
});

