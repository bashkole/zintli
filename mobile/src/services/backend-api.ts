/**
 * Backend API Service - Database-Connected Version
 * This service makes REAL API calls to Django backend (PostgreSQL database)
 * Replaces the AsyncStorage-based backend.ts
 */

import apiService from './api';
import { API_ENDPOINTS, API_CONFIG, buildUrl } from '../config/api';
import { Organization, User, Ingredient, Recipe, ShoppingList } from './backend';

class BackendAPIService {
  // Unit cache for performance
  private unitCache: Map<string, any> = new Map();
  
  /**
   * Check if user is authenticated
   */
  private async isAuthenticated(): Promise<boolean> {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('token');
      return !!token;
    } catch (error) {
      console.error('❌ Failed to check authentication status:', error);
      return false;
    }
  }

  /**
   * Ensure token is loaded from AsyncStorage before API calls
   */
  private async ensureToken(): Promise<void> {
    // Check if token is already set in apiService
    const currentToken = apiService.getToken();
    if (currentToken) {
      console.log('🔑 Token already loaded in API service:', currentToken.substring(0, 20) + '...');
      return; // Token already loaded
    }
    
    console.log('🔍 No token in API service, loading from storage...');
    
    // Load tokens from AsyncStorage
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('token');
      const refreshToken = await AsyncStorage.default.getItem('refreshToken');
      
      console.log('🔍 Token check from storage:', { 
        hasToken: !!token, 
        hasRefreshToken: !!refreshToken,
        tokenLength: token?.length || 0,
        tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
      });
      
      if (token) {
        apiService.setToken(token);
        console.log('🔑 Token loaded from storage and set in API service');
        
        // Verify token was set
        const verifyToken = apiService.getToken();
        console.log('🔍 Token verification after set:', { 
          set: !!verifyToken, 
          length: verifyToken?.length || 0,
          matches: verifyToken === token
        });
        
        if (!verifyToken) {
          console.error('❌ CRITICAL: Token was not set in API service!');
          throw new Error('Failed to set authentication token');
        }
      } else {
        console.warn('⚠️ No token found in storage - user may not be logged in');
        throw new Error('No authentication token available. Please log in first.');
      }
      
      if (refreshToken) {
        apiService.setRefreshToken(refreshToken);
        console.log('🔄 Refresh token loaded from storage');
      }
    } catch (error) {
      console.error('❌ Failed to load token from storage:', error);
      throw error; // Re-throw to stop API call
    }
  }

  /**
   * Clear all caches for immediate refresh
   */
  async clearCache(): Promise<void> {
    console.log('🧹 Clearing all caches...');
    // Clear API service cache
    apiService.clearCache();
    // Clear unit cache
    this.unitCache.clear();
    console.log('✅ All caches cleared');
  }

  /**
   * ========================================================================
   * INGREDIENTS (Django Food API)
   * ========================================================================
   */

  async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'>): Promise<Ingredient> {
    await this.ensureToken(); // Load token before API call
    console.log('🔨 Creating ingredient in database:', data.name);
    
    // Transform mobile app format to Django API format (await async transformation!)
    const foodData = await this.transformIngredientToFood(data);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.CREATE, {
      method: 'POST',
      body: foodData,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create ingredient');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log('✅ Ingredient created in database, cache cleared');
    return this.transformFoodToIngredient(response.data);
  }

  // Transform Django Food API response to mobile app Ingredient format
  private transformFoodToIngredient(food: any): Ingredient {
    try {
      // Helper function to extract unit name from nested object or string
      const getUnitName = (unit: any): string => {
        if (!unit) return '';
        if (typeof unit === 'string') return unit;
        if (typeof unit === 'object' && unit.name) return unit.name;
        console.warn('⚠️ Unexpected unit format:', unit);
        return '';
      };

      return {
        id: food.id,
        name: food.name || '',
        category: food.category || '',
        preferred_unit: getUnitName(food.preferred_unit) || getUnitName(food.preferred_shopping_unit),
        barcode: food.barcode,
        
        conversion: food.unit_equivalency ? {
          base_quantity: parseFloat(food.unit_equivalency.base_quantity) || 0,
          base_unit: food.unit_equivalency.base_unit || '',
          equivalent_quantity: parseFloat(food.unit_equivalency.equivalent_quantity) || 0,
          equivalent_unit: food.unit_equivalency.equivalent_unit || '',
        } : undefined,
        
        supplier: (food.pack_size || food.cost_per_pack || food.preferred_supplier) ? {
          id: food.preferred_supplier?.id,
          name: food.preferred_supplier?.supermarket_name || 
                food.preferred_supplier?.supermarket?.name || '',
          pack_size: parseFloat(food.pack_size) || 0,
          pack_unit: getUnitName(food.pack_unit),
          cost_per_pack: parseFloat(food.cost_per_pack) || 0,
          unit_cost: parseFloat(food.unit_cost) || 0,
        } : undefined,
        
        tax_type: food.tax_type || 'low',
        nutritional_values: food.nutritional_info || undefined,
        upc: food.upc,
        variants: Array.isArray(food.package_variants) ? food.package_variants : [],
        created_at: food.created_at,
      };
    } catch (error) {
      console.error('❌ Error transforming Food to Ingredient:', error);
      console.error('Food data:', food);
      throw error;
    }
  }
  
  // Transform mobile app Ingredient format to Django Food API format
  private async transformIngredientToFood(ingredient: Partial<Ingredient>): Promise<any> {
    try {
      console.log('🔄 transformIngredientToFood - Input:', ingredient);
      
      const foodData: any = {
        name: ingredient.name,
        category: ingredient.category,
        barcode: ingredient.barcode,
        tax_type: ingredient.tax_type || 'low',
        upc: ingredient.upc,
        package_variants: ingredient.variants || [],
      };
      
      console.log('🔄 Base food data created');
      
      // Transform nested conversion to flat unit_equivalency
      if (ingredient.conversion) {
        console.log('🔄 Adding conversion:', ingredient.conversion);
        foodData.unit_equivalency = {
          base_quantity: ingredient.conversion.base_quantity,
          base_unit: ingredient.conversion.base_unit,
          equivalent_quantity: ingredient.conversion.equivalent_quantity,
          equivalent_unit: ingredient.conversion.equivalent_unit,
        };
      }
      
      // Transform nested nutritional_values to flat nutritional_info
      if (ingredient.nutritional_values) {
        console.log('🔄 Adding nutritional info:', ingredient.nutritional_values);
        foodData.nutritional_info = ingredient.nutritional_values;
      }
      
      // Transform nested supplier to flat fields with unit lookup
      if (ingredient.supplier) {
        console.log('🔄 Processing supplier info:', ingredient.supplier);
        foodData.pack_size = ingredient.supplier.pack_size;
        foodData.cost_per_pack = ingredient.supplier.cost_per_pack;
        
        // Lookup or create pack unit by name
        if (ingredient.supplier.pack_unit) {
          console.log('🔄 Looking up pack unit:', ingredient.supplier.pack_unit);
          const packUnit = await this.getOrCreateUnit(ingredient.supplier.pack_unit);
          if (packUnit) {
            console.log('✅ Pack unit resolved to ID:', packUnit.id);
            foodData.pack_unit = packUnit.id;
          } else {
            console.warn('⚠️ Failed to resolve pack unit');
          }
        }
      }
      
      // Lookup or create preferred unit by name
      if (ingredient.preferred_unit) {
        console.log('🔄 Looking up preferred unit:', ingredient.preferred_unit);
        const preferredUnit = await this.getOrCreateUnit(ingredient.preferred_unit);
        if (preferredUnit) {
          console.log('✅ Preferred unit resolved to ID:', preferredUnit.id);
          foodData.preferred_unit = preferredUnit.id;
        } else {
          console.warn('⚠️ Failed to resolve preferred unit');
        }
      }
      
      console.log('🔄 Transformation complete. Output:', foodData);
      return foodData;
    } catch (error) {
      console.error('❌ Error transforming Ingredient to Food:', error);
      console.error('❌ Ingredient data:', ingredient);
      throw error;
    }
  }

  async getIngredients(): Promise<Ingredient[]> {
    await this.ensureToken();
    console.log('📖 Fetching ingredients from database...');
    
    const endpoint = API_ENDPOINTS.DJANGO.FOOD.LIST;
    console.log('🌐 Ingredient API Endpoint:', endpoint);
    
    const response = await apiService.djangoRequest(endpoint, {
      method: 'GET',
      cache: true,
    });

    const rawDataStr = response.data ? JSON.stringify(response.data, null, 2) : 'null';
    console.log('📡 Ingredient API Response:', {
      success: response.success,
      status: response.status,
      hasData: !!response.data,
      dataKeys: response.data ? Object.keys(response.data) : [],
      resultsLength: response.data?.results?.length,
      count: response.data?.count,
      rawData: rawDataStr.substring(0, 500)
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch ingredients:', response.error || response.status);
      return [];
    }

    // Handle both Django format: { count, results: [...] } and Express format: { success: true, data: [...] }
    let foods: any[] = [];
    
    if (response.data?.results && Array.isArray(response.data.results)) {
      // Django paginated format
      foods = response.data.results;
    } else if (response.data?.data && Array.isArray(response.data.data)) {
      // Express API format: { success: true, data: [...] }
      foods = response.data.data;
    } else if (Array.isArray(response.data)) {
      // Direct array response
      foods = response.data;
    } else if (response.data && typeof response.data === 'object') {
      // Try to extract any array from the response
      foods = [];
      console.warn('⚠️ Unexpected ingredient response format:', Object.keys(response.data));
    }
    
    console.log(`✅ Loaded ${foods.length} foods from database`);
    
    if (foods.length === 0) {
      console.warn('⚠️ No ingredients returned from API. Response structure:', {
        hasResults: !!response.data?.results,
        hasData: !!response.data,
        dataType: typeof response.data,
        dataIsArray: Array.isArray(response.data),
        fullResponse: JSON.stringify(response.data, null, 2)
      });
    }
    
    // Log first food item BEFORE transformation to see raw API data
    if (foods.length > 0) {
      console.log('📖 First food item (RAW from API):', JSON.stringify(foods[0], null, 2));
      console.log('📖 pack_size:', foods[0].pack_size);
      console.log('📖 cost_per_pack:', foods[0].cost_per_pack);
      console.log('📖 unit_cost:', foods[0].unit_cost);
      console.log('📖 preferred_unit:', foods[0].preferred_unit);
    }
    
    // Transform to mobile app format
    const ingredients = Array.isArray(foods) ? foods.map(food => this.transformFoodToIngredient(food)) : [];
    
    // Log first transformed ingredient
    if (ingredients.length > 0) {
      console.log('📖 First ingredient (AFTER transformation):', JSON.stringify(ingredients[0], null, 2));
    }
    
    return ingredients;
  }

  async getIngredient(id: number): Promise<Ingredient | null> {
    await this.ensureToken();
    console.log(`📖 Fetching ingredient ${id} from database...`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.DETAIL(id), {
      method: 'GET',
    });

    if (!response.success) {
      return null;
    }

    console.log(`✅ Loaded ingredient ${id}`);
    return this.transformFoodToIngredient(response.data);
  }

  async updateIngredient(id: number, data: Partial<Ingredient>): Promise<Ingredient> {
    await this.ensureToken();
    console.log(`🔨 Updating ingredient ${id} in database`);
    console.log('🔨 Mobile app data received:', JSON.stringify(data, null, 2));
    
    try {
      // Transform mobile app format to Django API format (now async!)
      console.log('🔄 Starting transformation...');
      const foodData = await this.transformIngredientToFood(data);
      console.log('🔄 Transformed to Django format:', JSON.stringify(foodData, null, 2));
      
      const endpoint = API_ENDPOINTS.DJANGO.FOOD.UPDATE(id);
      console.log('📡 Calling API endpoint:', endpoint);
      
      const response = await apiService.djangoRequest(endpoint, {
        method: 'PATCH',
        body: foodData,
      });

      console.log('📡 API Response success:', response.success);
      console.log('📡 API Response data:', response.data);

      if (!response.success) {
        console.error('❌ API returned error:', response.error);
        throw new Error(response.error || 'Failed to update ingredient');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Ingredient ${id} updated, cache cleared`);
      
      const transformed = this.transformFoodToIngredient(response.data);
      console.log('✅ Final result:', transformed);
      return transformed;
    } catch (error: any) {
      console.error('❌ updateIngredient error:', error);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
      throw error;
    }
  }

  async deleteIngredient(id: number): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Deleting ingredient ${id} from database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.DELETE(id), {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete ingredient');
    }

    console.log(`✅ Ingredient ${id} deleted`);
  }

  /**
   * ========================================================================
   * UNITS (Django Unit API)
   * ========================================================================
   */

  /**
   * Get all units from the API
   */
  async getUnits(): Promise<any[]> {
    await this.ensureToken();
    console.log('📏 Fetching units from database...');
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch units');
      return [];
    }

    // Handle different response formats:
    // Django paginated: {count, results: [...]}
    // Django simple: {success: true, data: [...]}
    // Direct array: [...]
    let units: any[] = [];
    if (Array.isArray(response.data)) {
      units = response.data;
    } else if (response.data?.results && Array.isArray(response.data.results)) {
      units = response.data.results;
    } else if (response.data?.data && Array.isArray(response.data.data)) {
      units = response.data.data;
    } else if (response.data && typeof response.data === 'object') {
      // Last resort: try to extract array from response
      console.warn('⚠️ Unexpected units response format:', Object.keys(response.data));
    }
    
    console.log(`✅ Loaded ${units.length} units from database`);
    
    // Update cache (ensure units is an array before forEach)
    if (Array.isArray(units) && units.length > 0) {
      units.forEach((unit: any) => {
        if (unit && unit.name) {
          this.unitCache.set(unit.name.toLowerCase(), unit);
        }
      });
    } else {
      console.warn('⚠️ No units found in response:', {
        hasData: !!response.data,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
        dataKeys: response.data ? Object.keys(response.data) : []
      });
    }
    
    return units;
  }

  /**
   * Get or create a unit by name
   */
  async getOrCreateUnit(name: string): Promise<any> {
    if (!name || name.trim() === '') {
      return null;
    }
    
    const normalizedName = name.trim().toLowerCase();
    
    // Check cache first
    if (this.unitCache.has(normalizedName)) {
      console.log(`✅ Unit "${name}" found in cache`);
      return this.unitCache.get(normalizedName);
    }
    
    // Fetch all units and search
    const units = await this.getUnits();
    const existing = units.find(u => u.name.toLowerCase() === normalizedName);
    
    if (existing) {
      console.log(`✅ Unit "${name}" found in database`);
      return existing;
    }
    
    // Create new unit
    console.log(`🔨 Creating new unit "${name}"...`);
    await this.ensureToken();
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.CREATE, {
      method: 'POST',
      body: {
        name: name.trim(),
        plural_name: name.trim(), // Default to same
        description: `Unit: ${name}`,
      },
    });

    if (response.success) {
      this.unitCache.set(normalizedName, response.data);
      console.log(`✅ Created unit "${name}" with ID ${response.data.id}`);
      return response.data;
    }
    
    console.error(`❌ Failed to create unit "${name}"`);
    return null;
  }

  /**
   * ========================================================================
   * SUPPLIER ACCOUNTS (Django SupplierAccount API)
   * ========================================================================
   */

  /**
   * Get all supplier accounts for current user
   */
  async getSupplierAccounts(supplierId?: number): Promise<any[]> {
    try {
      await this.ensureToken();
      const url = supplierId 
        ? `/api/supplier-account/?supermarket=${supplierId}`
        : API_ENDPOINTS.DJANGO.SUPPLIER_ACCOUNTS.LIST;
      
      console.log(`📖 Fetching supplier accounts from database${supplierId ? ` for supplier ${supplierId}` : ''}...`);
      
      const response = await apiService.djangoRequest(url, {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch supplier accounts:', response.error);
        return [];
      }

      const accounts = response.data?.results || response.data || [];
      console.log(`✅ Loaded ${accounts.length} supplier accounts`);
      return Array.isArray(accounts) ? accounts : [];
    } catch (error) {
      console.error('❌ Failed to fetch supplier accounts:', error);
      return [];
    }
  }

  /**
   * Update shopping list status for order workflow
   */
  async updateShoppingListStatus(id: number, status: 'draft' | 'submitted' | 'approved' | 'completed'): Promise<void> {
    await this.ensureToken();
    console.log(`📋 Updating shopping list ${id} status to: ${status}`);
    
    try {
      const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SHOPPING.UPDATE(id), {
        method: 'PATCH',
        body: { status },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to update status');
      }

      apiService.clearCache();
      console.log(`✅ Shopping list ${id} status updated to ${status}`);
    } catch (error: any) {
      console.error(`❌ Failed to update shopping list status:`, error);
      throw error;
    }
  }

  /**
   * ========================================================================
   * RECIPES (Django Recipe API)
   * ========================================================================
   */

  async createRecipe(data: Omit<Recipe, 'id' | 'created_at'>): Promise<Recipe> {
    await this.ensureToken();
    console.log('🔨 Creating recipe in database:', data.name);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.RECIPES.CREATE, {
      method: 'POST',
      body: {
        name: data.name,
        description: data.description || '',
        servings: data.yield?.quantity || 1,
        servings_text: data.yield?.unit || '',
        working_time: data.prep_time || 0,
        waiting_time: data.cook_time || 0,
        // TODO: Add steps and ingredients
      },
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create recipe');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log('✅ Recipe created in database, cache cleared');
    return response.data;
  }

  async getRecipes(): Promise<Recipe[]> {
    await this.ensureToken();
    console.log('📖 Fetching recipes from database...');
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.RECIPES.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch recipes');
      return [];
    }

    // Django returns paginated results: { count, results: [...] }
    const recipes = response.data?.results || response.data || [];
    console.log(`✅ Loaded ${recipes.length} recipes from database`);
    return Array.isArray(recipes) ? recipes : [];
  }

  async getRecipe(id: number): Promise<Recipe | null> {
    await this.ensureToken();
    console.log(`📖 Fetching recipe ${id} from database...`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.RECIPES.DETAIL(id), {
      method: 'GET',
    });

    if (!response.success) {
      return null;
    }

    console.log(`✅ Loaded recipe ${id}`);
    return response.data;
  }

  async updateRecipe(id: number, data: Partial<Recipe>): Promise<Recipe> {
    await this.ensureToken();
    console.log(`🔨 Updating recipe ${id} in database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.RECIPES.UPDATE(id), {
      method: 'PATCH',
      body: data,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to update recipe');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Recipe ${id} updated, cache cleared`);
    return response.data;
  }

  async deleteRecipe(id: number): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Deleting recipe ${id} from database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.RECIPES.DELETE(id), {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete recipe');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Recipe ${id} deleted, cache cleared`);
  }

  /**
   * ========================================================================
   * SHOPPING LISTS (Django Shopping List API)
   * ========================================================================
   */

  async createShoppingList(data: Omit<ShoppingList, 'id' | 'created_at'>): Promise<ShoppingList> {
    await this.ensureToken();
    console.log('🔨 Creating shopping list in database:', data.name);
    
    // ShoppingListRecipe model requires: name (optional), recipe (optional), mealplan (optional), servings (required)
    // For standalone lists (not from recipe), we use servings: 1 as a default
    const body = {
      name: data.name || 'Shopping List',
      servings: 1,  // Required field for ShoppingListRecipe
      recipe: null,  // Standalone list (not from recipe)
      mealplan: null,  // Not from meal plan
    };
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SHOPPING.CREATE, {
      method: 'POST',
      body,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create shopping list');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log('✅ Shopping list created in database, cache cleared');
    return response.data;
  }

  async getShoppingLists(): Promise<ShoppingList[]> {
    await this.ensureToken();
    console.log('📖 Fetching shopping lists from database...');
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SHOPPING.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch shopping lists:', response.error);
      return [];
    }

    // Handle different response formats (Django paginated or Express API)
    const rawDataStr = response.data ? JSON.stringify(response.data, null, 2) : 'null';
    console.log('📡 Shopping lists API Response:', {
      hasData: !!response.data,
      dataKeys: response.data ? Object.keys(response.data) : [],
      rawData: rawDataStr.substring(0, 300)
    });

    let lists: any[] = [];
    
    if (response.data?.results && Array.isArray(response.data.results)) {
      // Django paginated format: {count, results: [...]}
      lists = response.data.results;
    } else if (response.data?.data && Array.isArray(response.data.data)) {
      // Express API format: {success: true, data: [...]}
      lists = response.data.data;
    } else if (Array.isArray(response.data)) {
      // Direct array response
      lists = response.data;
    }
    
    console.log(`✅ Loaded ${lists.length} shopping lists from database`);
    return lists;
  }

  async getShoppingList(id: number): Promise<ShoppingList | null> {
    console.log(`📖 Fetching shopping list ${id} from database...`);
    
    // Get all lists and filter (Django API doesn't have detail endpoint for shopping lists)
    const lists = await this.getShoppingLists();
    const list = lists.find(l => l.id === id);
    
    console.log(list ? `✅ Found shopping list ${id}` : `⚠️ Shopping list ${id} not found`);
    return list || null;
  }

  async updateShoppingList(id: number, data: Partial<ShoppingList>): Promise<ShoppingList> {
    await this.ensureToken();
    console.log(`🔨 Updating shopping list ${id} in database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SHOPPING.UPDATE(id), {
      method: 'PATCH',
      body: data,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to update shopping list');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Shopping list ${id} updated, cache cleared`);
    return response.data;
  }

  async deleteShoppingList(id: number): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Deleting shopping list ${id} from database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SHOPPING.DELETE(id), {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete shopping list');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Shopping list ${id} deleted, cache cleared`);
  }

  /**
   * ========================================================================
   * PLACEHOLDER METHODS (to be implemented when endpoints are ready)
   * ========================================================================
   */

  /**
   * ========================================================================
   * ORGANIZATIONS (Django Organization API)
   * ========================================================================
   */

  async getOrganizations(): Promise<Organization[]> {
    try {
      await this.ensureToken();
      console.log('📖 Fetching organizations from database...');
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/organization/'), {
        method: 'GET',
        cache: false,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch organizations');
        return [];
      }

      // Log raw response for debugging
      console.log('📡 Raw organizations response:', {
        hasData: !!response.data,
        dataType: typeof response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        fullData: JSON.stringify(response.data, null, 2).substring(0, 500)
      });

      // Handle different response formats:
      // apiService wraps: {data: serverResponse, status, success}
      // Server response (updated): {success: true, data: {organizations: [...]}}
      // Legacy: {success: true, data: {organization: {...}}}
      let orgs: any[] = [];
      const serverData = response.data;
      
      if (serverData?.results && Array.isArray(serverData.results)) {
        // Django paginated format: {count, results: [...]}
        orgs = serverData.results;
        console.log('📋 Parsed as Django paginated format');
      } else if (serverData?.data?.organizations && Array.isArray(serverData.data.organizations)) {
        // Express API organizations array: {success: true, data: {organizations: [...]}}
        orgs = serverData.data.organizations;
        console.log('📋 Parsed as Express API organizations array format:', orgs.length, 'organizations');
      } else if (serverData?.data?.organization) {
        // Express API single organization (legacy): {success: true, data: {organization: {...}}}
        const org = serverData.data.organization;
        if (org && (org.id || org.name)) {
          orgs = [org];
          console.log('📋 Parsed as Express API single organization format (legacy):', org.name);
        } else {
          console.warn('⚠️ Organization object is invalid:', org);
        }
      } else if (serverData?.organization) {
        // Direct organization in data: {organization: {...}}
        const org = serverData.organization;
        if (org && (org.id || org.name)) {
          orgs = [org];
          console.log('📋 Parsed as direct organization format:', org.name);
        } else {
          console.warn('⚠️ Organization object is invalid:', org);
        }
      } else if (serverData?.data && Array.isArray(serverData.data)) {
        // Express API array format: {data: [...]}
        orgs = serverData.data;
        console.log('📋 Parsed as Express API array format');
      } else if (Array.isArray(serverData)) {
        // Direct array response
        orgs = serverData;
        console.log('📋 Parsed as direct array format');
      } else if (serverData && typeof serverData === 'object') {
        // Single organization object or try to extract
        if (serverData.id || serverData.name) {
          orgs = [serverData];
          console.log('📋 Parsed as single organization object');
        } else {
          console.warn('⚠️ Unexpected response format, cannot parse organizations');
          orgs = [];
        }
      }
      
      console.log(`✅ Loaded ${orgs.length} organizations from database`);
      if (orgs.length > 0) {
        console.log('📋 Organizations data:', orgs.map(o => ({ id: o.id, name: o.name })));
      }
      return orgs;
    } catch (error) {
      console.error('❌ Failed to fetch organizations:', error);
      return [];
    }
  }

  async createOrganization(name: string, type: string): Promise<Organization> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating organization in database:', name);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/organization/'), {
        method: 'POST',
        body: {
          name: name,
        },
      });

      if (!response.success) {
        // Extract error message from nested error structure
        let errorMessage = 'Failed to create organization';
        
        // Check response.error first (from apiService)
        if (response.error) {
          if (typeof response.error === 'string') {
            errorMessage = response.error;
          } else if (response.error.message) {
            errorMessage = response.error.message;
          }
        }
        
        // Check errorData if available (from apiService)
        const errorData = (response as any).errorData;
        if (errorData) {
          if (typeof errorData === 'string') {
            errorMessage = errorData;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          } else if (errorData.error?.message) {
            errorMessage = errorData.error.message;
          }
        }
        
        // Check for 409 conflict (duplicate name) and provide user-friendly message
        if (response.status === 409) {
          errorMessage = 'An organization with this name already exists. Please choose a different name.';
        }
        
        throw new Error(errorMessage);
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ Organization created in database, cache cleared');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to create organization:', error);
      // Re-throw with proper error message if it's already an Error object
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(error.message || 'Failed to create organization');
    }
  }

  async deleteOrganization(id: string | number): Promise<void> {
    try {
      await this.ensureToken();
      // Convert to string if number (for UUID support)
      const orgId = String(id);
      console.log(`🗑️ Deleting organization ${orgId} from database`);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/organization/${orgId}/`), {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete organization');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Organization ${orgId} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete organization ${id}:`, error);
      throw error;
    }
  }

  async getUsers(): Promise<User[]> {
    try {
      await this.ensureToken();
      console.log('📖 Fetching users from database...');
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/user/'), {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch users');
        return [];
      }

      // Users API doesn't use pagination
      const users = response.data || [];
      console.log(`✅ Loaded ${users.length} users from database`);
      
      // Transform to expected format
      return users.map((u: any) => ({
        id: u.id,
        name: u.display_name || u.username,
        email: u.email,
        role: 'user', // Default, can be enhanced
        organization_id: 1, // Will be from UserSpace
        created_at: u.date_joined || new Date().toISOString(),
        password_changed: false,
      }));
    } catch (error) {
      console.error('❌ Failed to fetch users:', error);
      return [];
    }
  }

  async createUser(name: string, email: string, role: string, organizationId: number): Promise<User> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating user in database:', name, email, role);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/user/create_user/'), {
        method: 'POST',
        body: {
          name,
          email,
          role,
          space_id: organizationId,
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ User created in database, cache cleared');
      console.log('🔑 Temporary password:', response.data.temp_password);
      
      return {
        id: response.data.id,
        name: response.data.name,
        email: response.data.email,
        role: response.data.role,
        organization_id: organizationId,
        created_at: new Date().toISOString(),
        password_changed: false,
        temp_password: response.data.temp_password,
      };
    } catch (error: any) {
      console.error('❌ Failed to create user:', error);
      throw error;
    }
  }

  async updateUser(id: number, data: any): Promise<User> {
    try {
      await this.ensureToken();
      console.log(`🔧 Updating user ${id} in database`, data);
      
      // Transform frontend fields to Django User model fields
      const body: any = {};
      if (data.name) {
        const nameParts = data.name.trim().split(' ');
        body.first_name = nameParts[0] || '';
        body.last_name = nameParts.slice(1).join(' ') || '';
      }
      if (data.first_name !== undefined) body.first_name = data.first_name;
      if (data.last_name !== undefined) body.last_name = data.last_name;
      if (data.email !== undefined) body.email = data.email;
      // Note: username, role, organization_id cannot be changed via PATCH /api/user/{id}/
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/user/${id}/`), {
        method: 'PATCH',
        body,
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to update user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ User ${id} updated in database, cache cleared`);
      return response.data;
    } catch (error: any) {
      console.error(`❌ Failed to update user ${id}:`, error);
      throw error;
    }
  }

  async deleteUser(id: number): Promise<void> {
    try {
      await this.ensureToken();
      console.log(`🗑️ Deleting user ${id} from database`);
      
      const response = await apiService.request(`/api/user/${id}/`, {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ User ${id} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete user ${id}:`, error);
      throw error;
    }
  }

  /**
   * ========================================================================
   * SUPPLIERS (Django Supermarket API)
   * ========================================================================
   */

  async getSuppliers(): Promise<any[]> {
    try {
      await this.ensureToken();
      console.log('📖 Fetching suppliers (Supermarkets) from database...');
      
      // Request max page size to get all suppliers in one request
      // Django DefaultPagination supports page_size up to 200 (max_page_size)
      // NOTE: Django router registers as 'supermarket' not 'supplier'
      const url = buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/supermarket/?page_size=200');
      console.log('🌐 Supplier API URL:', url);
      
      const response = await apiService.request(url, {
        method: 'GET',
        cache: true,
      });

      const rawDataStr = response.data ? JSON.stringify(response.data, null, 2) : 'null';
      console.log('📡 Supplier API Response:', {
        success: response.success,
        status: response.status,
        hasData: !!response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        resultsLength: response.data?.results?.length,
        count: response.data?.count,
        rawData: rawDataStr.substring(0, 500)
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch suppliers:', response.error || response.status);
        return [];
      }

      // Handle both Django format: { count, results: [...] } and Express format: { success: true, data: [...] }
      let suppliers: any[] = [];
      let totalCount = 0;
      
      if (response.data?.results && Array.isArray(response.data.results)) {
        // Django paginated format
        suppliers = response.data.results;
        totalCount = response.data.count || suppliers.length;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        // Express API format: { success: true, data: [...] }
        suppliers = response.data.data;
        totalCount = suppliers.length;
      } else if (Array.isArray(response.data)) {
        // Direct array response
        suppliers = response.data;
        totalCount = suppliers.length;
      } else if (response.data && typeof response.data === 'object') {
        // Try to extract any array from the response
        suppliers = [];
        totalCount = 0;
        console.warn('⚠️ Unexpected supplier response format:', Object.keys(response.data));
      }
      
      console.log(`✅ Loaded ${suppliers.length} of ${totalCount} suppliers from database`);
      
      if (suppliers.length > 0) {
        console.log('📦 First supplier sample:', JSON.stringify(suppliers[0], null, 2));
      } else {
        console.warn('⚠️ No suppliers returned from API. Response structure:', {
          hasResults: !!response.data?.results,
          hasData: !!response.data,
          dataType: typeof response.data,
          dataIsArray: Array.isArray(response.data)
        });
      }
      
      // If there are more suppliers than the page size, fetch remaining pages
      if (totalCount > suppliers.length && response.data?.next) {
        console.log(`📄 Fetching remaining suppliers (${totalCount - suppliers.length} more)...`);
        const allSuppliers = [...suppliers];
        let nextUrl = response.data.next;
        let page = 2;
        
        while (nextUrl && allSuppliers.length < totalCount) {
          try {
            const nextResponse = await apiService.request(nextUrl, {
              method: 'GET',
              cache: true,
            });
            
            if (nextResponse.success && nextResponse.data?.results) {
              allSuppliers.push(...nextResponse.data.results);
              nextUrl = nextResponse.data.next;
              page++;
              console.log(`📄 Page ${page}: Loaded ${nextResponse.data.results.length} more suppliers (${allSuppliers.length}/${totalCount})`);
            } else {
              break;
            }
          } catch (error) {
            console.error(`❌ Failed to fetch page ${page}:`, error);
            break;
          }
        }
        
        console.log(`✅ Loaded all ${allSuppliers.length} suppliers from database`);
        return Array.isArray(allSuppliers) ? allSuppliers : [];
      }
      
      return Array.isArray(suppliers) ? suppliers : [];
    } catch (error) {
      console.error('❌ Failed to fetch suppliers:', error);
      return [];
    }
  }

  async createSupplier(data: any): Promise<any> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating supplier (Supermarket) in database:', data.name);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/supermarket/'), {
        method: 'POST',
        body: {
          name: data.name,
          description: data.notes || '',
          logo_uri: data.logo_uri || null,
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create supplier');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ Supplier created in database, cache cleared');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create supplier:', error);
      throw error;
    }
  }

  async updateSupplier(id: number, data: any): Promise<any> {
    try {
      await this.ensureToken();
      console.log(`🔧 Updating supplier ${id} in database:`, data.name);
      
      const body: any = {};
      if (data.name) body.name = data.name;
      if (data.notes !== undefined) body.description = data.notes;
      if (data.description !== undefined) body.description = data.description;
      if (data.opening_hours !== undefined) body.opening_hours = data.opening_hours;
      if (data.logo_uri !== undefined) body.logo_uri = data.logo_uri;
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/supermarket/${id}/`), {
        method: 'PATCH',
        body,
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to update supplier');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Supplier ${id} updated in database, cache cleared`);
      return response.data;
    } catch (error: any) {
      console.error(`❌ Failed to update supplier ${id}:`, error);
      throw error;
    }
  }

  async deleteSupplier(id: string | number): Promise<void> {
    try {
      await this.ensureToken();
      // Convert to string if number (for UUID support)
      const supplierId = String(id);
      console.log(`🗑️ Deleting supplier ${supplierId} from database`);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/supermarket/${supplierId}/`), {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete supplier');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Supplier ${supplierId} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete supplier ${id}:`, error);
      throw error;
    }
  }


  async createSupplierAccount(data: any): Promise<any> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating supplier account in database:', data.account_number);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/supplier-account/'), {
        method: 'POST',
        body: data,
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create supplier account');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ Supplier account created in database, cache cleared');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to create supplier account:', error);
      throw error;
    }
  }

  async deleteSupplierAccount(id: number): Promise<void> {
    try {
      await this.ensureToken();
      console.log(`🗑️ Deleting supplier account ${id} from database`);
      
      const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/supplier-account/${id}/`), {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete supplier account');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Supplier account ${id} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete supplier account ${id}:`, error);
      throw error;
    }
  }

  async getSites(): Promise<any[]> {
    await this.ensureToken();
    console.log('📍 Loading sites from database...');
    
    const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/site/'), {
      method: 'GET',
    });

    if (!response.success) {
      console.error('Failed to load sites:', response.error);
      return [];
    }

    const sites = response.data?.results || response.data || [];
    console.log(`✅ Loaded ${sites.length} sites from database`);
    return sites;
  }

  async createSite(siteData: any): Promise<any> {
    await this.ensureToken();
    console.log('📍 Creating site in database:', siteData);
    
    // Only send fields the SiteSerializer accepts
    const body: any = {
      name: siteData.name,
      organization: siteData.organization, // ID expected
      address: siteData.address || '',
      country: siteData.country || '',
      region: siteData.region || '',
      tax_region: siteData.tax_region || null,
      is_active: siteData.is_active !== undefined ? siteData.is_active : true,
    };
    
    const response = await apiService.request(buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/site/'), {
      method: 'POST',
      body,
    });

    if (!response.success) {
      console.error('Failed to create site:', response.error);
      throw new Error(response.error || 'Failed to create site');
    }

    console.log(`✅ Site created successfully with ID: ${response.data?.id}`);
    return response.data;
  }

  async getTaxRates(regionId?: string): Promise<any[]> {
    console.log('⚠️ Tax rates API not implemented yet');
    return [];
  }

  async getTaxRegions(): Promise<any[]> {
    console.log('⚠️ Tax regions API not implemented yet');
    return [];
  }

  async updateTaxRate(rate: any): Promise<any> {
    console.log('⚠️ Update tax rate API not implemented yet');
    return rate;
  }

  async saveSiteTaxOverride(siteId: string, override: any): Promise<any> {
    console.log('⚠️ Save site tax override API not implemented yet');
    return override;
  }

  async removeSiteTaxOverride(siteId: string, rateType: string): Promise<void> {
    console.log('⚠️ Remove site tax override API not implemented yet');
  }

  async getSiteTaxRates(siteId: string): Promise<any[]> {
    console.log('⚠️ Get site tax rates API not implemented yet');
    return [];
  }

  /**
   * ========================================================================
   * REPORTS & ANALYTICS
   * ========================================================================
   */

  async getCostSummary(params: {
    siteId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any> {
    try {
      await this.ensureToken();
      const queryParams = new URLSearchParams({
        from: params.startDate.toISOString().split('T')[0],
        to: params.endDate.toISOString().split('T')[0],
        ...(params.siteId && { site_id: params.siteId }),
      });
      
      const response = await apiService.request(`/reports/cost-summary?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch cost summary:', error);
      return { totalGross: 0, totalNet: 0, totalTax: 0, breakdown: [] };
    }
  }

  async getExpenseAnalytics(params: {
    siteId?: string;
    supplierId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any> {
    try {
      await this.ensureToken();
      const queryParams = new URLSearchParams({
        period_start: params.startDate.toISOString().split('T')[0],
        period_end: params.endDate.toISOString().split('T')[0],
        ...(params.siteId && { site_id: params.siteId }),
        ...(params.supplierId && { supplier_id: params.supplierId }),
      });
      
      const response = await apiService.request(`/expense-analytics?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch expense analytics:', error);
      return { grossTotal: 0, netTotal: 0, taxTotal: 0, categories: [] };
    }
  }

  async getSupplierPerformance(params: {
    siteId?: string;
    supplierId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any[]> {
    try {
      await this.ensureToken();
      const queryParams = new URLSearchParams({
        from: params.startDate.toISOString().split('T')[0],
        to: params.endDate.toISOString().split('T')[0],
        ...(params.siteId && { site_id: params.siteId }),
        ...(params.supplierId && { supplier_id: params.supplierId }),
      });
      
      const response = await apiService.request(`/reports/supplier-performance?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch supplier performance:', error);
      return [];
    }
  }
}

const backendAPIService = new BackendAPIService();
export default backendAPIService;

