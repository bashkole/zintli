import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SUPPLIER_COLORS } from '../../src/constants/supplierColors';
import { INGREDIENT_CATEGORIES } from '../../src/constants/ingredientCategories';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import COLORS from '../../src/constants/colors';
import React, { useState, useEffect } from 'react';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { navigationEmitter } from '../../src/utils/navigation';

const PRIVILEGED_INGREDIENT_SCOPE_ROLES = new Set(['organization_admin', 'manager', 'super_admin']);

const normalizeRoleName = (value: unknown): string =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const canUseAllSitesIngredientScope = (rawUser: any): boolean => {
  if (!rawUser || typeof rawUser !== 'object') return false;

  const roleCandidates: string[] = [];
  const pushRole = (value: unknown) => {
    const normalized = normalizeRoleName(value);
    if (normalized) roleCandidates.push(normalized);
  };

  pushRole(rawUser?.role?.name);
  pushRole(rawUser?.role);
  pushRole(rawUser?.raw?.role?.name);
  pushRole(rawUser?.raw?.role);

  if (Array.isArray(rawUser?.user_organizations)) {
    rawUser.user_organizations.forEach((uo: any) => {
      pushRole(uo?.role?.name);
      pushRole(uo?.role_name);
    });
  }

  return roleCandidates.some((roleName) => PRIVILEGED_INGREDIENT_SCOPE_ROLES.has(roleName));
};

export default function IngredientsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [allowAllSitesIngredients, setAllowAllSitesIngredients] = useState(false);
  const [canToggleAllSitesIngredients, setCanToggleAllSitesIngredients] = useState(false);

  useEffect(() => {
    loadIngredients();
  }, [allowAllSitesIngredients]);

  // Reload data when screen comes into focus
  // Reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadIngredients();
    }, [allowAllSitesIngredients])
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

      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const [currentSiteRaw, userRaw] = await Promise.all([
        AsyncStorage.default.getItem('currentSite'),
        AsyncStorage.default.getItem('user'),
      ]);

      let selectedSiteId: string | undefined;
      if (currentSiteRaw) {
        try {
          const currentSite = JSON.parse(currentSiteRaw);
          selectedSiteId = currentSite?.id ? String(currentSite.id) : undefined;
        } catch (parseError) {
          console.warn('⚠️ Failed to parse currentSite from storage:', parseError);
        }
      }

      let canUseOverride = false;
      if (userRaw) {
        try {
          const storedUser = JSON.parse(userRaw);
          canUseOverride = canUseAllSitesIngredientScope(storedUser);
        } catch (parseError) {
          console.warn('⚠️ Failed to parse user from storage:', parseError);
        }
      }

      setCanToggleAllSitesIngredients(canUseOverride);
      const allowAllSites = canUseOverride ? allowAllSitesIngredients : false;

      if (!canUseOverride && allowAllSitesIngredients) {
        setAllowAllSitesIngredients(false);
      }

      const allIngredients = await backendService.getIngredients({
        siteId: selectedSiteId,
        allowAllSites,
      });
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
  const allCount = (ingredients || []).length;
  const categoryCounts: Record<string, number> = { all: allCount };
  INGREDIENT_CATEGORIES.forEach((cat) => {
    categoryCounts[cat.toLowerCase().replace(/\s+/g, '_')] = (ingredients || []).filter(
      (i) => i?.category?.toLowerCase() === cat.toLowerCase()
    ).length;
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={[styles.header, { paddingTop: Math.max(60, insets.top + 16) }]}>
        <Text style={styles.headerTitle}>Ingredients</Text>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.headerTextButton}
            onPress={() => router.push('/add-ingredient-from-supplier')}
          >
            <Ionicons name="search" size={16} color={COLORS.background} />
            <Text style={styles.headerTextButtonLabel}>Add</Text>
          </Pressable>
          <Pressable
            style={styles.addButton}
            onPress={() => router.push('/add-ingredient-entry')}
          >
            <Ionicons name="barcode-outline" size={20} color={COLORS.background} />
          </Pressable>
        </View>
      </View>
      
      <OfflineBanner />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={[styles.contentContainer, { paddingBottom: 80 + insets.bottom }]}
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

        {canToggleAllSitesIngredients && (
          <Pressable
            style={styles.scopeToggleRow}
            onPress={() => setAllowAllSitesIngredients((prev) => !prev)}
          >
            <Ionicons
              name={allowAllSitesIngredients ? 'checkbox-outline' : 'square-outline'}
              size={20}
              color={allowAllSitesIngredients ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.scopeToggleText}>Allow all ingredients from all sites</Text>
          </Pressable>
        )}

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
            {INGREDIENT_CATEGORIES.map((cat) => {
              const filterKey = cat.toLowerCase();
              const count = categoryCounts[filterKey.replace(/\s+/g, '_')] ?? 0;
              return (
                <Pressable
                  key={cat}
                  style={[styles.filterButton, selectedFilter !== filterKey && styles.filterButtonInactive]}
                  onPress={() => setSelectedFilter(filterKey)}
                >
                  <Text style={[styles.filterText, selectedFilter !== filterKey && styles.filterTextInactive]}>
                    {cat} ({count})
                  </Text>
                </Pressable>
              );
            })}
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
            {filteredIngredients.map((ingredient) => {
              const packCost = Number(ingredient?.supplier?.cost_per_pack ?? 0);
              const priceValue = packCost;
              const priceUnit = 'pack';

              return (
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
                      name="nutrition-outline" 
                      size={22} 
                      color={ingredient.supplier ? COLORS.primary : COLORS.textMuted} 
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
                    {ingredient.supplier && priceValue > 0 ? (
                      <>
                        <Text style={styles.costValue}>
                          ${priceValue.toFixed(2)}
                        </Text>
                        <Text style={styles.costUnit}>/{priceUnit}</Text>
                      </>
                    ) : (
                      <Text style={styles.noCost}>No cost</Text>
                    )}
                  </View>
                  <View style={styles.chevronColumn}>
                    {ingredient.supplier ? (
                      <View
                        style={[
                          styles.supplierColorBadge,
                          {
                            backgroundColor:
                              (ingredient.supplier.color && ingredient.supplier.color.trim())
                                ? ingredient.supplier.color
                                : SUPPLIER_COLORS[0],
                          },
                        ]}
                      />
                    ) : null}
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
            )})}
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
              onPress={() => router.push('/add-ingredient-entry')}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 36,
  },
  headerTextButtonLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.background,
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
  scopeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  scopeToggleText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

