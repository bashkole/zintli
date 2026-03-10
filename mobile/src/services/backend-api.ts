/**
 * Backend API Service - FastAPI backend only.
 */

import apiService from './api';
import { API_ENDPOINTS, API_CONFIG, buildUrl } from '../config/api';
import { Organization, User, Ingredient, Recipe, ShoppingList } from './backend';
import { navigationEmitter } from '../utils/navigation';

/**
 * Custom error for authentication failures
 */
export class AuthenticationError extends Error {
  constructor(message: string = 'Authentication required') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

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
   * Throws AuthenticationError if token is missing, which should trigger redirect to login
   */
  private async ensureToken(): Promise<void> {
    // If redirect is already in progress, throw immediately to stop execution
    if (navigationEmitter.isRedirectingToLogin()) {
      throw new AuthenticationError('Redirecting to login...');
    }
    
    // Double-check after async import to catch race conditions
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    if (navigationEmitter.isRedirectingToLogin()) {
      throw new AuthenticationError('Redirecting to login...');
    }

    // Check if token is already set in apiService
    const currentToken = apiService.getToken();
    const currentRefreshToken = apiService.getRefreshToken();
    
    // Load tokens from AsyncStorage to ensure refresh token is always available
    const refreshToken = await AsyncStorage.default.getItem('refreshToken') || await AsyncStorage.default.getItem('refresh_token');
    
    // Always ensure refresh token is set, even if token is already loaded
    if (refreshToken && !currentRefreshToken) {
      apiService.setRefreshToken(refreshToken);
      console.log('🔄 Refresh token loaded from storage and set in API service');
      
      // Migrate refresh token key if needed
      if (await AsyncStorage.default.getItem('refresh_token') && !await AsyncStorage.default.getItem('refreshToken')) {
        await AsyncStorage.default.setItem('refreshToken', refreshToken);
        console.log('🔄 Migrated refresh token key');
      }
    }
    
    if (currentToken) {
      console.log('🔑 Token already loaded in API service:', currentToken.substring(0, 20) + '...');
      console.log('🔍 Refresh token status:', { 
        hasRefreshToken: !!apiService.getRefreshToken(),
        refreshTokenLength: apiService.getRefreshToken()?.length || 0
      });
      return; // Token already loaded
    }
    
    console.log('🔍 No token in API service, loading from storage...');
    
    // Load tokens from AsyncStorage
    try {
      // Check both 'token' and 'access_token' for backward compatibility
      const token = await AsyncStorage.default.getItem('token') || await AsyncStorage.default.getItem('access_token');
      
      console.log('🔍 Token check from storage:', { 
        hasToken: !!token, 
        hasRefreshToken: !!refreshToken,
        tokenLength: token?.length || 0,
        tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
      });
      
      if (token) {
        // Decode JWT to check if it's a valid Express token
        // Express tokens contain userId, email, role fields
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            // Use base64 decode that works in React Native (not Node Buffer)
            // Base64 URL-safe decode with padding
            let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            const pad = base64.length % 4;
            if (pad) {
              base64 += new Array(5 - pad).join('=');
            }
            const payload = JSON.parse(atob(base64));
            
            console.log('🔍 Token payload preview:', {
              hasUserId: !!payload.userId,
              hasEmail: !!payload.email,
              hasRole: !!payload.role,
              exp: payload.exp,
              iat: payload.iat,
              isExpired: payload.exp ? Date.now() / 1000 > payload.exp : false
            });
            
            // Check if token is expired
            if (payload.exp && Date.now() / 1000 > payload.exp) {
              console.warn('⚠️ Token is expired, will attempt refresh');
              // Don't throw here - let the API service try to refresh
            }
            
            if (!payload.sub && !payload.userId && !payload.email) {
              console.warn('⚠️ Token missing user identity (sub/userId/email), clearing');
              await this.handleAuthFailure();
              throw new AuthenticationError('Invalid token format - please log in again');
            }
          }
        } catch (decodeError) {
          // If it's an AuthenticationError, re-throw it
          if (decodeError instanceof AuthenticationError) {
            throw decodeError;
          }
          console.warn('⚠️ Could not decode token, might be invalid format:', decodeError);
          // Don't fail here - let the API try to use it and see what happens
        }
        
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
          // Clear tokens and redirect to login
          await this.handleAuthFailure();
          throw new AuthenticationError('Failed to set authentication token');
        }
        
        // If token was stored as 'access_token', migrate to 'token' for consistency
        if (await AsyncStorage.default.getItem('access_token') && !await AsyncStorage.default.getItem('token')) {
          await AsyncStorage.default.setItem('token', token);
          console.log('🔄 Migrated token from access_token to token key');
        }
      } else {
        console.warn('⚠️ No token found in storage - user is not logged in');
        // Clear any stale tokens and redirect to login
        await this.handleAuthFailure();
        throw new AuthenticationError('No authentication token available. Please log in first.');
      }
      
      if (refreshToken) {
        apiService.setRefreshToken(refreshToken);
        console.log('🔄 Refresh token loaded from storage');
        
        // Migrate refresh token key if needed
        if (await AsyncStorage.default.getItem('refresh_token') && !await AsyncStorage.default.getItem('refreshToken')) {
          await AsyncStorage.default.setItem('refreshToken', refreshToken);
          console.log('🔄 Migrated refresh token key');
        }
      }
    } catch (error) {
      console.error('❌ Failed to load token from storage:', error);
      if (error instanceof AuthenticationError) {
        throw error; // Re-throw authentication errors
      }
      // For other errors, still trigger auth failure handling
      await this.handleAuthFailure();
      throw new AuthenticationError('Failed to load authentication token');
    }
  }

  /**
   * Handle authentication failure by clearing tokens and redirecting to login
   */
  private async handleAuthFailure(): Promise<void> {
    try {
      console.log('🚪 Handling authentication failure - clearing tokens and redirecting to login');
      
      // Clear tokens from API service
      apiService.clearToken();
      apiService.clearCache();
      
      // Clear tokens from AsyncStorage
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.default.multiRemove(['token', 'access_token', 'refreshToken', 'refresh_token', 'user', 'currentSite']);
      
      // Emit event to redirect to login
      navigationEmitter.redirectToLogin();
    } catch (error) {
      console.error('❌ Error handling auth failure:', error);
    }
  }

  private unwrapPayload<T>(payload: any): T {
    if (payload && typeof payload === 'object' && payload !== null && 'data' in payload) {
      return (payload as { data: T }).data;
    }

    return payload as T;
  }

  private extractListResponse(payload: any): { items: any[]; total: number; next?: string } {
    if (!payload) {
      return { items: [], total: 0 };
    }

    if (Array.isArray(payload)) {
      return { items: payload, total: payload.length };
    }

    if (payload.results && Array.isArray(payload.results)) {
      return {
        items: payload.results,
        total: typeof payload.count === 'number' ? payload.count : payload.results.length,
        next: typeof payload.next === 'string' && payload.next.length > 0 ? payload.next : undefined,
      };
    }

    if (payload.data && Array.isArray(payload.data)) {
      const paginationNext =
        typeof payload.pagination?.next === 'string' && payload.pagination.next.length > 0
          ? payload.pagination.next
          : undefined;

      // Check for total in multiple locations: payload.total or payload.pagination.total
      const total = typeof payload.total === 'number'
        ? payload.total
        : typeof payload.pagination?.total === 'number'
          ? payload.pagination.total
          : Array.isArray(payload.data)
            ? payload.data.length
            : 0;

      return {
        items: payload.data,
        total,
        next: paginationNext,
      };
    }

    if (payload.items && Array.isArray(payload.items)) {
      return {
        items: payload.items,
        total: typeof payload.total === 'number' ? payload.total : payload.items.length,
        next: typeof payload.next === 'string' && payload.next.length > 0 ? payload.next : undefined,
      };
    }

    const listKey = payload.recipes ? 'recipes' : payload.products ? 'products' : payload.ingredients ? 'ingredients' : payload.suppliers ? 'suppliers' : payload.orders ? 'orders' : payload.shoppingLists ? 'shoppingLists' : payload.users ? 'users' : null;
    if (listKey && Array.isArray(payload[listKey])) {
      const items = payload[listKey] as any[];
      const total = typeof payload.pagination?.total === 'number' ? payload.pagination.total : items.length;
      return { items, total };
    }

    return {
      items: [],
      total: typeof payload.total === 'number' ? payload.total : 0,
      next: typeof payload.next === 'string' && payload.next.length > 0 ? payload.next : undefined,
    };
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
   * INGREDIENTS (FastAPI)
   * ========================================================================
   */

  /**
   * Lookup a product by barcode in the global pool
   */
  async lookupBarcode(barcode: string): Promise<{ found: boolean; product?: any; barcode?: any; message: string }> {
    await this.ensureToken();
    console.log(`🔍 Looking up barcode: ${barcode}`);
    
    const response = await apiService.apiRequest(
      `${API_ENDPOINTS.FOOD.LOOKUP_BARCODE}?barcode=${encodeURIComponent(barcode)}`,
      { method: 'GET' }
    );

    if (!response.success) {
      console.warn('⚠️ Barcode lookup failed:', response.error);
      return { found: false, message: response.error || 'Failed to lookup barcode' };
    }

    console.log('✅ Barcode lookup result:', response.data);
    return response.data;
  }

  async getSupplierPoolProducts(params: {
    supplierId: string;
    locationId: string;
    search?: string;
    skip?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; skip: number; limit: number }> {
    await this.ensureToken();

    const query = new URLSearchParams();
    query.append('location_id', params.locationId);
    if (params.search && params.search.trim()) {
      query.append('search', params.search.trim());
    }
    query.append('skip', String(params.skip ?? 0));
    query.append('limit', String(params.limit ?? 200));

    const endpoint = `${API_ENDPOINTS.FOOD.SUPPLIER_POOL_PRODUCTS(String(params.supplierId))}?${query.toString()}`;
    const response = await apiService.apiRequest(endpoint, {
      method: 'GET',
      cache: false,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch supplier ingredients');
    }

    const payload = response.data || {};
    const items = Array.isArray(payload.items) ? payload.items : [];
    const total = typeof payload.total === 'number' ? payload.total : items.length;

    return {
      items,
      total,
      skip: typeof payload.skip === 'number' ? payload.skip : (params.skip ?? 0),
      limit: typeof payload.limit === 'number' ? payload.limit : (params.limit ?? 200),
    };
  }

  /**
   * Allocate an existing product from the pool to a location
   */
  async allocateProductToLocation(productId: string, locationId: string, organizationId?: string | null): Promise<any> {
    await this.ensureToken();
    console.log(`📦 Allocating product ${productId} to location ${locationId}`);

    const body: Record<string, any> = {
      product_id: productId,
    };
    if (organizationId) {
      body.organization_id = organizationId;
    }
    
    const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.ALLOCATE(locationId), {
      method: 'POST',
      body,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to allocate product to location');
    }

    apiService.clearCache();
    console.log('✅ Product allocated to location');
    return response.data;
  }

  /**
   * Create a minimal product (ingredient) for add-to-shopping flow.
   * Uses FastAPI ProductCreate schema: name, category, unit.
   */
  async createProductSimple(data: { name: string; category?: string; unit: string }): Promise<{ id: string }> {
    await this.ensureToken();
    const body = {
      name: data.name.trim(),
      category: (data.category || 'Other').trim(),
      unit: (data.unit || 'unit').trim(),
    };
    const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.CREATE, {
      method: 'POST',
      body,
    });
    if (!response.success) {
      throw new Error(response.error || 'Failed to create ingredient');
    }
    apiService.clearCache();
    return { id: String(response.data?.id ?? response.data?.pk ?? response.data) };
  }

  async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'> & Record<string, any>): Promise<Ingredient> {
    await this.ensureToken(); // Load token before API call
    console.log('🔨 Creating ingredient in database:', data.name);
    
    // Transform mobile app format to API format (await async transformation!)
    const foodData = await this.transformIngredientToFood(data);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.CREATE, {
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

  // Transform API response to mobile app Ingredient format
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

      const parsedPackSize = parseFloat(food.pack_size) || 0;
      const parsedCostPerPack = parseFloat(food.cost_per_pack) || 0;
      const parsedUnitCost =
        parseFloat(food.calculated_unit_cost) ||
        parseFloat(food.usable_unit_cost) ||
        parseFloat(food.unit_cost) ||
        parseFloat(food.preferred_supplier?.unit_cost) ||
        (parsedPackSize > 0 ? parsedCostPerPack / parsedPackSize : parsedCostPerPack);
      const parsedCalculatedUnitCost = parseFloat(food.calculated_unit_cost) || parsedUnitCost;
      const parsedUsableUnitCost = parseFloat(food.usable_unit_cost) || undefined;
      const parsedYieldPercent =
        parseFloat(food.yield_percent) ||
        parseFloat(food.preferred_supplier?.yield_percent) ||
        undefined;

      return {
        id: food.id,
        name: food.name || '',
        category: food.category || '',
        preferred_unit: (food.unit && String(food.unit).trim()) ? String(food.unit).trim() : (getUnitName(food.preferred_unit) || getUnitName(food.preferred_shopping_unit) || ''),
        barcode: food.barcode,
        
        conversion: food.unit_equivalency ? {
          base_quantity: parseFloat(food.unit_equivalency.base_quantity) || 0,
          base_unit: food.unit_equivalency.base_unit || '',
          equivalent_quantity: parseFloat(food.unit_equivalency.equivalent_quantity) || 0,
          equivalent_unit: food.unit_equivalency.equivalent_unit || '',
        } : undefined,
        
        supplier: (food.pack_size || food.cost_per_pack || food.preferred_supplier) ? ({
          id: food.preferred_supplier?.id,
          name: food.preferred_supplier?.name ||
                food.preferred_supplier?.supermarket_name ||
                food.preferred_supplier?.supermarket?.name || '',
          color: food.preferred_supplier?.color,
          pack_size: parsedPackSize,
          pack_unit: getUnitName(food.pack_unit),
          cost_per_pack: parsedCostPerPack,
          unit_cost: parsedUnitCost,
          calculated_unit_cost: parsedCalculatedUnitCost,
          usable_unit_cost: parsedUsableUnitCost,
          yield_percent: parsedYieldPercent,
        } as any) : undefined,
        
        tax_type: food.tax_type || 'low',
        nutritional_values: food.nutritional_info || undefined,
        upc: food.upc,
        variants: Array.isArray(food.package_variants) ? food.package_variants : [],
        created_at: food.created_at ?? food.createdAt,
      };
    } catch (error) {
      console.error('❌ Error transforming Food to Ingredient:', error);
      console.error('Food data:', food);
      throw error;
    }
  }
  
  // Transform mobile app Ingredient format to API format
  private async transformIngredientToFood(ingredient: Partial<Ingredient> & Record<string, any>): Promise<any> {
    try {
      console.log('🔄 transformIngredientToFood - Input:', ingredient);
      
      const normalizedMainBarcode = typeof ingredient.barcode === 'string' ? ingredient.barcode.trim() : '';
      const normalizedVariants = Array.isArray(ingredient.variants)
        ? ingredient.variants
            .map((v: any) => ({
              ...v,
              barcode: typeof v?.barcode === 'string' ? v.barcode.trim() : '',
            }))
            .filter((v: any) => Boolean(v.barcode))
        : [];

      const barcodesPayload: any[] = [];
      if (normalizedMainBarcode) {
        barcodesPayload.push({
          barcode: normalizedMainBarcode,
          format: 'CODE_128',
          type: 'PRIMARY',
          is_active: true,
        });
      }
      normalizedVariants.forEach((variant: any) => {
        barcodesPayload.push({
          barcode: variant.barcode,
          format: 'CODE_128',
          type: 'SECONDARY',
          is_active: true,
        });
      });

      const foodData: any = {
        name: ingredient.name,
        category: ingredient.category,
        base_unit: ingredient.preferred_unit || 'unit', // required by FastAPI ProductCreate - must be base_unit not unit
        barcode: normalizedMainBarcode || undefined,
        tax_type: ingredient.tax_type || 'low',
        upc: ingredient.upc,
        package_variants: normalizedVariants,
        barcodes: barcodesPayload,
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
      
      // Transform supplier data - handle both nested supplier object AND root-level fields
      // Root-level fields (from create-ingredient.tsx) take precedence
      if (ingredient.preferred_supplier_id || ingredient.supplier?.id) {
        foodData.preferred_supplier_id = ingredient.preferred_supplier_id || ingredient.supplier?.id;
        console.log('🔄 Setting preferred_supplier_id:', foodData.preferred_supplier_id);
      }
      
      if (ingredient.pack_size !== undefined || ingredient.supplier?.pack_size !== undefined) {
        foodData.pack_size = ingredient.pack_size !== undefined ? ingredient.pack_size : ingredient.supplier?.pack_size;
        console.log('🔄 Setting pack_size:', foodData.pack_size);
      }
      
      if (ingredient.cost_per_pack !== undefined || ingredient.supplier?.cost_per_pack !== undefined) {
        foodData.cost_per_pack = ingredient.cost_per_pack !== undefined ? ingredient.cost_per_pack : ingredient.supplier?.cost_per_pack;
        console.log('🔄 Setting cost_per_pack:', foodData.cost_per_pack);
      }
      
      if (ingredient.pack_unit !== undefined || ingredient.supplier?.pack_unit !== undefined) {
        foodData.pack_unit = ingredient.pack_unit !== undefined ? ingredient.pack_unit : ingredient.supplier?.pack_unit;
        console.log('🔄 Setting pack_unit:', foodData.pack_unit);
      }
      
      // Handle yield_percent from root level or nested supplier object
      if (ingredient.yield_percent !== undefined && ingredient.yield_percent !== null) {
        foodData.yield_percent = ingredient.yield_percent;
        console.log('🔄 Setting yield_percent from root:', foodData.yield_percent);
      } else if ((ingredient.supplier as any)?.yield_percent !== undefined && (ingredient.supplier as any).yield_percent !== null) {
        foodData.yield_percent = (ingredient.supplier as any).yield_percent;
        console.log('🔄 Setting yield_percent from supplier:', foodData.yield_percent);
      }
      
      // preferred_unit is a string field, not a UUID reference
      if (ingredient.preferred_unit) {
        console.log('🔄 Setting preferred unit:', ingredient.preferred_unit);
        foodData.preferred_unit = ingredient.preferred_unit;
      }
      
      console.log('🔄 Transformation complete. Output:', foodData);
      return foodData;
    } catch (error) {
      console.error('❌ Error transforming Ingredient to Food:', error);
      console.error('❌ Ingredient data:', ingredient);
      throw error;
    }
  }

  async getIngredients(options?: { siteId?: string; allowAllSites?: boolean }): Promise<Ingredient[]> {
    await this.ensureToken();
    console.log('📖 Fetching ingredients from database...');

    const queryParams = new URLSearchParams();
    if (options?.siteId) {
      queryParams.append('site_id', options.siteId);
    }
    if (options?.allowAllSites) {
      queryParams.append('allow_all_sites', 'true');
    }

    const endpoint = queryParams.toString()
      ? `${API_ENDPOINTS.FOOD.LIST}?${queryParams.toString()}`
      : API_ENDPOINTS.FOOD.LIST;
    console.log('🌐 Ingredient API Endpoint:', endpoint);
    
    const response = await apiService.apiRequest(endpoint, {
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

    // Handle backend response shapes: products, results, data, or direct array
    let foods: any[] = [];
    
    if (response.data?.products && Array.isArray(response.data.products)) {
      // FastAPI product_service list_products: { products: [...], pagination: {...} }
      foods = response.data.products;
    } else if (response.data?.results && Array.isArray(response.data.results)) {
      // Paginated format: { count, results: [...] }
      foods = response.data.results;
    } else if (response.data?.data && Array.isArray(response.data.data)) {
      // Express API format: { success: true, data: [...] }
      foods = response.data.data;
    } else if (Array.isArray(response.data)) {
      // Direct array response
      foods = response.data;
    } else if (response.data && typeof response.data === 'object') {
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

  async getIngredient(id: string | number): Promise<Ingredient | null> {
    await this.ensureToken();
    const idStr = String(id);
    console.log(`📖 Fetching ingredient ${idStr} from database...`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.DETAIL(idStr), {
      method: 'GET',
    });

    if (!response.success) {
      return null;
    }

    console.log(`✅ Loaded ingredient ${idStr}`);
    return this.transformFoodToIngredient(response.data);
  }

  async updateIngredient(id: string | number, data: Partial<Ingredient>): Promise<Ingredient> {
    await this.ensureToken();
    const idStr = String(id);
    console.log(`🔨 Updating ingredient ${idStr} in database`);
    console.log('🔨 Mobile app data received:', JSON.stringify(data, null, 2));
    
    try {
      // Transform mobile app format to API format (async)
      console.log('🔄 Starting transformation...');
      const foodData = await this.transformIngredientToFood(data);
      console.log('Transformed to API format:', JSON.stringify(foodData, null, 2));
      
      const endpoint = API_ENDPOINTS.FOOD.UPDATE(idStr);
      console.log('📡 Calling API endpoint:', endpoint);
      
      const response = await apiService.apiRequest(endpoint, {
        method: 'PUT',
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

  async deleteIngredient(id: string | number): Promise<void> {
    await this.ensureToken();
    const idStr = String(id);
    console.log(`🗑️ Deleting ingredient ${idStr} from database`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.DELETE(idStr), {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete ingredient');
    }

    console.log(`✅ Ingredient ${idStr} deleted`);
  }

  /**
   * Remove an ingredient from a location's pool (soft delete the location_product link)
   * This does NOT delete the ingredient itself - other locations can still use it
   */
  async removeIngredientFromPool(productId: string | number, locationId: string): Promise<void> {
    await this.ensureToken();
    const productIdStr = String(productId);
    console.log(`🗑️ Removing ingredient ${productIdStr} from location ${locationId} pool`);
    
    const endpoint = `/api/v1/ingredients/locations/${locationId}/products/${productIdStr}`;
    const response = await apiService.apiRequest(endpoint, {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to remove ingredient from pool');
    }

    console.log(`✅ Ingredient ${productIdStr} removed from location ${locationId} pool`);
  }

  /**
   * ========================================================================
   * UNITS (FastAPI)
   * ========================================================================
   */

  /**
   * Get all units from the API
   */
  async getUnits(): Promise<any[]> {
    await this.ensureToken();
    console.log('📏 Fetching units from database...');
    
    const response = await apiService.apiRequest(API_ENDPOINTS.UNITS.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch units');
      return [];
    }

    // Handle different response formats:
    // Paginated: { count, results: [...] } or { success: true, data: [...] }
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

    // Backend has no create-unit endpoint; use synthetic unit so callers get an id-like value
    const createUrl = (API_ENDPOINTS.UNITS as { CREATE?: string }).CREATE;
    if (!createUrl) {
      console.warn(`⚠️ Unit "${name}" not in list and create not supported; using synthetic unit`);
      const synthetic = { id: name.trim().toLowerCase(), name: name.trim() };
      this.unitCache.set(normalizedName, synthetic);
      return synthetic;
    }

    // Create new unit via API when supported
    console.log(`🔨 Creating new unit "${name}"...`);
    await this.ensureToken();

    const response = await apiService.apiRequest(createUrl, {
      method: 'POST',
      body: {
        name: name.trim(),
        plural_name: name.trim(),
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
   * SUPPLIER ACCOUNTS (Unified Express API)
   * ========================================================================
   */

  /**
   * Get all supplier accounts for current user
   */
  async getSupplierAccounts(supplierId?: string | number): Promise<any[]> {
    try {
      await this.ensureToken();
      
      // If redirect is in progress, return empty array immediately
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect in progress, skipping supplier accounts fetch');
        return [];
      }

      const supplierFilter = supplierId !== undefined ? String(supplierId) : undefined;

      const apiUrl = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.SUPPLIERS.LIST);
      console.log(`📖 Fetching supplier accounts from unified API${supplierFilter ? ` for supplier ${supplierFilter}` : ''}...`);

      const response = await apiService.request(apiUrl, {
        method: 'GET',
        cache: true,
      });

      // Handle 401 authentication errors
      if (response.status === 401 || (response.error && response.error.includes('authentication'))) {
        console.warn('⚠️ Authentication failed for supplier accounts request');
        await this.handleAuthFailure();
        return [];
      }

      if (!response.success) {
        console.warn('⚠️ Failed to fetch supplier accounts:', response.error);
        return [];
      }

      const rawAccounts = response.data?.data ?? response.data ?? [];
      const accounts = Array.isArray(rawAccounts) ? rawAccounts : [];

      const filteredAccounts = supplierFilter
        ? accounts.filter((account) => {
            const normalizedFilter = supplierFilter.toLowerCase();
            const supplierIdMatch =
              (typeof account.supplierId === 'string' && account.supplierId.toLowerCase() === normalizedFilter) ||
              (typeof account.supplier_id === 'string' && account.supplier_id.toLowerCase() === normalizedFilter);
            const nestedSupplierMatch =
              account.supplier &&
              ((typeof account.supplier.id === 'string' && account.supplier.id.toLowerCase() === normalizedFilter) ||
               (typeof account.supplier.supermarket_id === 'string' && account.supplier.supermarket_id.toLowerCase() === normalizedFilter));
            return supplierIdMatch || nestedSupplierMatch;
          })
        : accounts;

      console.log(`✅ Loaded ${filteredAccounts.length} supplier accounts${supplierFilter ? ` after filtering` : ''}`);
      return filteredAccounts;
    } catch (error) {
      // If it's an AuthenticationError, don't log as error - redirect is handling it
      if (error instanceof AuthenticationError) {
        console.log('🚪 Authentication required, redirecting to login');
        return [];
      }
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
      const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.UPDATE(String(id)), {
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
   * ORDERS (Modern API /api/suppliers/orders)
   * ========================================================================
   */

  /**
   * Get all orders for the current organization
   */
  async getOrders(query?: { 
    status?: string; 
    supplierId?: string; 
    locationId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: any[]; total?: number }> {
    try {
      // Check if redirect is already in progress - if so, return empty array immediately
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect in progress, skipping orders fetch');
        return { data: [] };
      }

      await this.ensureToken();
      
      // Check again after ensureToken (in case it triggered a redirect)
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect triggered during token check, skipping orders fetch');
        return { data: [] };
      }

      console.log('📋 Fetching orders from database...');
      
      const queryParams = new URLSearchParams();
      if (query?.status) queryParams.append('status', query.status);
      if (query?.supplierId) queryParams.append('supplierId', query.supplierId);
      if (query?.locationId) queryParams.append('locationId', query.locationId);
      if (query?.dateFrom) queryParams.append('dateFrom', query.dateFrom);
      if (query?.dateTo) queryParams.append('dateTo', query.dateTo);
      if (query?.page) queryParams.append('page', String(query.page));
      if (query?.limit) queryParams.append('limit', String(query.limit));

      const baseUrl = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.ORDERS.LIST);
      const url = queryParams.toString() ? `${baseUrl}?${queryParams.toString()}` : baseUrl;

      const response = await apiService.request(url, {
        method: 'GET',
        cache: true,
        skipRedirectOn401: true, // Don't redirect on 401 - we'll fall back to shopping lists
      });

      // Check if redirect was triggered during the request
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect triggered during orders request');
        return { data: [] };
      }

      // If we got a 401, the apiService already tried to refresh and failed
      // For the orders endpoint, if it returns 401, it might mean the endpoint doesn't exist yet
      // So we'll try to fall back to shopping lists instead of redirecting
      if (response.status === 401 || !response.success) {
        // If redirect is already in progress, don't try fallback
        if (navigationEmitter.isRedirectingToLogin()) {
          console.log('🚪 Authentication failed, redirect in progress - skipping fallback');
          return { data: [] };
        }

        // For 401, try fallback to shopping lists (endpoint might not be implemented yet)
        // For other errors, also try fallback
        console.warn('⚠️ Orders API returned error:', response.status, response.error);
        console.log('📋 Falling back to shopping lists...');
        try {
          // Check redirect status before fallback
          if (navigationEmitter.isRedirectingToLogin()) {
            console.log('🚪 Redirect in progress, skipping fallback');
            return { data: [] };
          }
          
          const shoppingLists = await this.getShoppingLists();
          
          // Check again after fallback attempt
          if (navigationEmitter.isRedirectingToLogin()) {
            console.log('🚪 Redirect triggered during fallback');
            return { data: [] };
          }
          
          const ordersData = Array.isArray(shoppingLists) ? shoppingLists.map((list: any) => ({
            id: list.id,
            name: list.name || `Order #${list.id}`,
            type: 'shopping_list',
            status: list.status || 'draft',
            supplier: list.supplier || 'Mixed Suppliers',
            items: typeof list.itemCount === 'number'
              ? list.itemCount
              : Array.isArray(list.items)
                ? list.items.length
                : list.items || 0,
            total: 0,
            created_at: list.created_at,
          })) : [];
          console.log('✅ Fallback successful, loaded', ordersData.length, 'orders from shopping lists');
          return { data: ordersData };
        } catch (fallbackError) {
          // If fallback also fails with auth error, don't log as error
          if (fallbackError instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
            console.log('🚪 Fallback also requires authentication');
            return { data: [] };
          }
          console.error('❌ Fallback to shopping lists failed:', fallbackError);
          return { data: [] };
        }
      }

      const orders = response.data?.data || response.data || [];
      const total = response.data?.pagination?.total || (Array.isArray(orders) ? orders.length : 0);
      
      console.log(`✅ Loaded ${Array.isArray(orders) ? orders.length : 0} orders from database`);
      return { data: Array.isArray(orders) ? orders : [], total };
    } catch (error) {
      // If it's an AuthenticationError, don't try fallback - redirect is handling it
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, redirect in progress');
        return { data: [] };
      }

      console.error('❌ Failed to fetch orders:', error);
      // Fallback to shopping lists on non-auth errors
      try {
        console.log('📋 Falling back to shopping lists...');
        const shoppingLists = await this.getShoppingLists();
        const ordersData = Array.isArray(shoppingLists) ? shoppingLists.map((list: any) => ({
          id: list.id,
          name: list.name || `Order #${list.id}`,
          type: 'shopping_list',
          status: list.status || 'draft',
          supplier: list.supplier || 'Mixed Suppliers',
          items: typeof list.itemCount === 'number'
            ? list.itemCount
            : Array.isArray(list.items)
              ? list.items.length
              : list.items || 0,
          total: 0,
          created_at: list.created_at,
        })) : [];
        return { data: ordersData };
      } catch (fallbackError) {
        // If fallback also fails with auth error, don't log as error
        if (fallbackError instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
          console.log('🚪 Fallback also requires authentication');
          return { data: [] };
        }
        console.error('❌ Fallback to shopping lists also failed:', fallbackError);
        return { data: [] };
      }
    }
  }

  /**
   * Submit order for approval
   */
  async submitOrder(id: number): Promise<any> {
    try {
      await this.ensureToken();
      console.log(`📋 Submitting order ${id}...`);
      await this.updateShoppingListStatus(id, 'submitted');
      return { success: true, id };
    } catch (error: any) {
      console.error('❌ Failed to submit order:', error);
      throw error;
    }
  }

  /**
   * Approve order
   */
  async approveOrder(id: number): Promise<any> {
    try {
      await this.ensureToken();
      console.log(`📋 Approving order ${id}...`);
      await this.updateShoppingListStatus(id, 'approved');
      return { success: true, id };
    } catch (error: any) {
      console.error('❌ Failed to approve order:', error);
      throw error;
    }
  }

  /**
   * Complete order
   */
  async completeOrder(id: number): Promise<any> {
    try {
      await this.ensureToken();
      console.log(`📋 Completing order ${id}...`);
      await this.updateShoppingListStatus(id, 'completed');
      return { success: true, id };
    } catch (error: any) {
      console.error('❌ Failed to complete order:', error);
      throw error;
    }
  }

  /**
   * Cancel order
   */
  async cancelOrder(id: number, reason?: string): Promise<any> {
    try {
      await this.ensureToken();
      console.log(`📋 Cancelling order ${id}...`);
      // For now, we'll just update status - in the future this might need a separate endpoint
      await this.updateShoppingListStatus(id, 'draft');
      return { success: true, id };
    } catch (error: any) {
      console.error('❌ Failed to cancel order:', error);
      throw error;
    }
  }

  /**
   * ========================================================================
   * RECIPES (FastAPI)
   * ========================================================================
   */

  async createRecipe(data: Omit<Recipe, 'id' | 'created_at'>): Promise<Recipe> {
    await this.ensureToken();
    console.log('🔨 Creating recipe in database:', data.name);
    
    const body: any = {
      name: data.name,
      description: data.description ?? null,
      servings: data.yield?.quantity ?? 1,
      ingredients: Array.isArray(data.ingredients) ? data.ingredients.map((i: any) => ({
        product_id: i.productId ?? i.product_id,
        quantity: i.quantity ?? 1,
        unit: i.unit ?? 'unit',
        notes: i.notes ?? null,
      })) : [],
      instructions: Array.isArray(data.instructions) && data.instructions.length > 0
        ? data.instructions
        : ['Add instructions in edit screen'],
      prep_time: data.prep_time ?? null,
      cook_time: data.cook_time ?? null,
    };
    const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.CREATE, {
      method: 'POST',
      body,
    });

    if (!response.success) {
      const err = typeof response.error === 'string' ? response.error : JSON.stringify(response.error);
      throw new Error(err || 'Failed to create recipe');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log('✅ Recipe created in database, cache cleared');
    return response.data;
  }

  async getRecipes(): Promise<Recipe[]> {
    await this.ensureToken();
    console.log('📖 Fetching recipes from database...');
    
    const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch recipes');
      return [];
    }

    // API may return paginated { count, results: [...] } or { recipes: [...], pagination }
    const recipes = response.data?.results || response.data || [];
    console.log(`✅ Loaded ${recipes.length} recipes from database`);
    return Array.isArray(recipes) ? recipes : [];
  }

  async getRecipe(id: string): Promise<Recipe | null> {
    await this.ensureToken();
    console.log(`📖 Fetching recipe ${id} from database...`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.DETAIL(id), {
      method: 'GET',
    });

    if (!response.success) {
      return null;
    }

    console.log(`✅ Loaded recipe ${id}`);
    return response.data;
  }

  async updateRecipe(id: string, data: Partial<Recipe>): Promise<Recipe> {
    await this.ensureToken();
    console.log(`🔨 Updating recipe ${id} in database`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.UPDATE(id), {
      method: 'PUT',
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

  async deleteRecipe(id: string): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Deleting recipe ${id} from database`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.DELETE(id), {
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
   * SHOPPING LISTS (FastAPI)
   * ========================================================================
   */

  async createShoppingList(data: Omit<ShoppingList, 'id' | 'created_at'>): Promise<ShoppingList> {
    await this.ensureToken();
    console.log('🔨 Creating shopping list in database:', data.name);
    
    const body = {
      name: data.name || 'Shopping List',
      location_id: (data as any).location_id ?? null,
    };
    
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.CREATE, {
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
    
    // Shopping lists (FastAPI)
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch shopping lists:', response.error);
      return [];
    }

    const payload = response.data;
    const rawDataStr = payload ? JSON.stringify(payload, null, 2) : 'null';
    console.log('📡 Shopping lists API Response:', {
      hasData: !!payload,
      dataKeys: payload ? Object.keys(payload) : [],
      rawData: rawDataStr.substring(0, 300),
    });

    const candidateArrays = [
      payload?.results,
      payload?.data?.results,
      payload?.data?.shopping_lists,
      payload?.data?.shoppingLists,
      payload?.shopping_lists,
      payload?.shoppingLists,
      payload?.lists,
      payload?.data,
      payload,
    ];

    let lists: any[] | undefined;
    for (const candidate of candidateArrays) {
      if (Array.isArray(candidate)) {
        lists = candidate;
        break;
      }
    }

    if (!Array.isArray(lists)) {
      console.warn('⚠️ Unable to parse shopping lists from response payload');
      return [];
    }

    const normalizeSupplierName = (list: any): string => {
      if (typeof list?.supplier === 'string') {
        return list.supplier;
      }
      return (
        list?.supplier?.name ??
        list?.preferred_supplier?.name ??
        list?.supplier_name ??
        list?.vendor?.name ??
        ''
      );
    };

    const normalizeId = (list: any): string => {
      const candidate =
        list?.id ??
        list?.uuid ??
        list?.pk ??
        list?.list_id ??
        list?.shopping_list_id ??
        list?.slug ??
        list?.code;

      if (candidate === undefined || candidate === null) {
        return '';
      }

      return String(candidate);
    };

    const normalizedLists = lists.map((list: any) => {
      const itemsArray = Array.isArray(list?.items) ? list.items : undefined;
      const rawItemCount =
        list?.item_count ??
        list?.items_count ??
        list?.items ??
        list?.total_items ??
        0;
      const numericItemCount =
        typeof rawItemCount === 'number'
          ? rawItemCount
          : parseInt(String(rawItemCount), 10);
      const itemCount = itemsArray?.length ?? (Number.isFinite(numericItemCount) ? numericItemCount : 0);

      return {
        ...list,
        id: normalizeId(list),
        name: list?.name ?? list?.title ?? `Shopping List ${normalizeId(list) || ''}`.trim(),
        supplier: normalizeSupplierName(list),
        itemCount,
      };
    });

    console.log(`✅ Loaded ${normalizedLists.length} shopping lists from database`);
    return normalizedLists;
  }

  async getShoppingList(id: string | number): Promise<ShoppingList | null> {
    const idStr = String(id);
    console.log(`📖 Fetching shopping list ${idStr} from database...`);
    try {
      const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.DETAIL(idStr), {
        method: 'GET',
      });
      if (!response.success) return null;
      const d = response.data;
      const rawItems = Array.isArray(d?.items) ? d.items : [];
      const items = rawItems.map((i: any) => ({
        ...i,
        id: i?.id,
        ingredient: i?.productName ?? i?.product_id ?? i?.ingredient ?? String(i?.productId ?? i?.product_id ?? ''),
        quantity: typeof i?.quantity === 'number' ? String(i.quantity) : (i?.quantity ?? ''),
        unit: i?.unit ?? '',
        checked: Boolean(i?.checked),
      }));
      return {
        ...d,
        id: String(d?.id ?? idStr),
        name: d?.name ?? 'Shopping List',
        items,
      };
    } catch {
      const lists = await this.getShoppingLists();
      const list = lists.find((l: any) => String(l?.id) === idStr);
      return list || null;
    }
  }

  async updateShoppingList(id: string | number, data: Partial<ShoppingList>): Promise<ShoppingList> {
    await this.ensureToken();
    const idStr = String(id);
    console.log(`🔨 Updating shopping list ${idStr} in database`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.UPDATE(idStr), {
      method: 'PATCH',
      body: data,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to update shopping list');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Shopping list ${idStr} updated, cache cleared`);
    return response.data;
  }

  async addShoppingListItem(
    listId: string,
    data: { productId: string; quantity: number; unit: string; notes?: string | null }
  ): Promise<any> {
    await this.ensureToken();
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.ITEMS(listId), {
      method: 'POST',
      body: {
        product_id: data.productId,
        quantity: data.quantity,
        unit: data.unit,
        notes: data.notes ?? null,
      },
    });
    if (!response.success) {
      throw new Error(response.error || 'Failed to add item to shopping list');
    }
    apiService.clearCache();
    return response.data;
  }

  async updateShoppingListItem(
    listId: string,
    itemId: string,
    data: { quantity?: number; unit?: string; notes?: string | null; checked?: boolean; sortOrder?: number }
  ): Promise<any> {
    await this.ensureToken();
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.ITEM(listId, itemId), {
      method: 'PUT',
      body: {
        quantity: data.quantity,
        unit: data.unit,
        notes: data.notes ?? null,
        checked: data.checked,
        sort_order: data.sortOrder,
      },
    });
    if (!response.success) {
      throw new Error(response.error || 'Failed to update item');
    }
    apiService.clearCache();
    return response.data;
  }

  async deleteShoppingListItem(listId: string, itemId: string): Promise<void> {
    await this.ensureToken();
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.ITEM(listId, itemId), {
      method: 'DELETE',
    });
    if (!response.success) {
      throw new Error(response.error || 'Failed to remove item');
    }
    apiService.clearCache();
  }

  async checkShoppingListItem(listId: string, itemId: string, checked: boolean): Promise<any> {
    await this.ensureToken();
    const response = await apiService.apiRequest(
      `${API_ENDPOINTS.SHOPPING.ITEM(listId, itemId)}/check?checked=${encodeURIComponent(checked)}`,
      { method: 'PATCH' }
    );
    if (!response.success) {
      throw new Error(response.error || 'Failed to update check state');
    }
    apiService.clearCache();
    return response.data;
  }

  async deleteShoppingList(id: string | number): Promise<void> {
    await this.ensureToken();
    const idStr = String(id);
    console.log(`🗑️ Deleting shopping list ${idStr} from database`);
    
    const response = await apiService.apiRequest(API_ENDPOINTS.SHOPPING.DELETE(idStr), {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete shopping list');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Shopping list ${idStr} deleted, cache cleared`);
  }

  /**
   * ========================================================================
   * PLACEHOLDER METHODS (to be implemented when endpoints are ready)
   * ========================================================================
   */

  /**
   * ========================================================================
   * ORGANIZATIONS (FastAPI / settings)
   * ========================================================================
   */

  async getOrganizations(): Promise<Organization[]> {
    try {
      await this.ensureToken();
      const response = await apiService.apiRequest(API_ENDPOINTS.ORGANIZATIONS.LIST, { method: 'GET', cache: false });
      if (!response.success) return [];
      const data = response.data;
      if (Array.isArray(data)) {
        return data.map((o: any) => ({
          id: o.id,
          name: o.name,
          type: o.type ?? 'Restaurant',
          country: o.domain ?? o.country ?? '',
        }));
      }
      if (data && typeof data === 'object' && data.id) {
        return [{ id: data.id, name: data.name, type: data.type ?? 'Restaurant', country: data.domain ?? data.country ?? '' }];
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch organizations:', error);
      return [];
    }
  }

  async createOrganization(name: string, type: string): Promise<Organization> {
    await this.ensureToken();
    const response = await apiService.apiRequest(API_ENDPOINTS.ORGANIZATIONS.CREATE, {
      method: 'POST',
      body: { name: name.trim(), type: type || 'Restaurant' },
    });
    if (!response.success) throw new Error((response as any).error || 'Failed to create organization');
    apiService.clearCache();
    const d = response.data as any;
    return { id: d?.id ?? d?.organization?.id, name: d?.name ?? d?.organization?.name ?? name, type: d?.type ?? type };
  }

  /**
   * Update an organization by ID. User must belong to the organization.
   */
  async updateOrganization(id: string | number, data: Partial<{ name: string; type?: string; country?: string; domain?: string | null }>): Promise<Organization> {
    await this.ensureToken();
    const idStr = String(id);
    const body: { name?: string; type?: string; domain?: string | null } = {};
    if (data.name !== undefined) body.name = data.name;
    if (data.type !== undefined) body.type = data.type;
    if (data.domain !== undefined) body.domain = data.domain ?? null;
    else if (data.country !== undefined) body.domain = (data.country || '').trim() || null;
    const response = await apiService.apiRequest(API_ENDPOINTS.ORGANIZATIONS.UPDATE(idStr), {
      method: 'PUT',
      body,
    });
    if (!response.success) throw new Error((response as any).error || 'Failed to update organization');
    apiService.clearCache();
    const d = response.data as any;
    return { id: d?.id ?? idStr, name: d?.name ?? data.name, type: d?.type ?? data.type };
  }

  async deleteOrganization(_id: string | number): Promise<void> {
    throw new Error('Delete organization is not supported; use web admin.');
  }

  async getUsers(): Promise<User[]> {
    try {
      await this.ensureToken();
      const response = await apiService.apiRequest(API_ENDPOINTS.USERS.LIST, { method: 'GET', cache: false });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch users');
        return [];
      }

      const payload = response.data;

      const findUsersArray = (value: unknown, depth = 0): any[] | null => {
        if (!value || depth > 4) {
          return null;
        }

        if (Array.isArray(value)) {
          return value;
        }

        if (typeof value === 'object') {
          const typed = value as Record<string, unknown>;

          const preferredKeys = ['users', 'results', 'data', 'items'];
          for (const key of preferredKeys) {
            if (Array.isArray(typed[key])) {
              return typed[key] as any[];
            }
          }

          for (const key of Object.keys(typed)) {
            const nested = findUsersArray(typed[key], depth + 1);
            if (Array.isArray(nested)) {
              return nested;
            }
          }
        }

        return null;
      };

      const usersArray = findUsersArray(payload);

      if (!Array.isArray(usersArray)) {
        console.warn('⚠️ Users payload is not an array. Response shape:', {
          hasResults: Array.isArray(payload?.results),
          hasUsersKey: Array.isArray(payload?.users),
          hasDataUsers: Array.isArray(payload?.data?.users),
          hasDataArray: Array.isArray(payload?.data),
          payloadType: typeof payload,
        });
        return [];
      }

      const users = usersArray;

      console.log(`✅ Loaded ${users.length} users from database`);
      
      return users.map((u: any) => {
        const firstName = u.firstName || u.first_name || '';
        const lastName = u.lastName || u.last_name || '';
        const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
        const fallbackName = u.name || u.display_name || u.username || u.email || 'User';
        const roleObject = u.role && typeof u.role === 'object'
          ? u.role
          : {
              id: u.roleId || u.role_id || undefined,
              name: (typeof u.role === 'string' && u.role.trim()) ? u.role : undefined,
            };
        const legacyOrgId = u.organization_id || u.organizationId || u.organization?.id;
        const normalizedOrgId =
          legacyOrgId !== undefined && legacyOrgId !== null
            ? Number(legacyOrgId)
            : 0;

        return {
          id: u.id || u.user_id || u.uuid || u.pk,
          name: fullName.length > 0 ? fullName : fallbackName,
          email: u.email || u.username || '',
          role: roleObject,
          organization_id: Number.isFinite(normalizedOrgId) ? normalizedOrgId : 0,
          created_at: u.createdAt || u.created_at || u.date_joined || new Date().toISOString(),
          password_changed: Boolean(u.passwordChangedAt || u.password_changed_at || u.password_changed),
          temp_password: u.temp_password,
          raw: u,
        };
      });
    } catch (error) {
      console.error('❌ Failed to fetch users:', error);
      return [];
    }
  }

  async createUser(name: string, email: string, role: string, organizationId: number): Promise<User> {
    try {
      await this.ensureToken();
      console.log('Creating user via API:', name, email, role);

      const nameParts = (name || '').trim().split(/\s+/).filter(Boolean);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ').trim() || '.';

      const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.USERS.CREATE), {
        method: 'POST',
        body: {
          email,
          first_name: firstName,
          last_name: lastName,
          role_name: role,
          organization_id: organizationId,
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ User created in database, cache cleared');
      const createdUserPayload = response.data?.user ?? response.data;
      const tempPassword =
        response.data?.temporaryPassword ??
        response.data?.temp_password ??
        createdUserPayload?.temporaryPassword ??
        createdUserPayload?.temp_password;

      const resFirstName = createdUserPayload?.firstName || createdUserPayload?.first_name || '';
      const resLastName = createdUserPayload?.lastName || createdUserPayload?.last_name || '';
      const fullName = [resFirstName, resLastName].filter(Boolean).join(' ').trim() || createdUserPayload?.name || name;

      console.log('🔑 Temporary password:', tempPassword);
      
      return {
        id: createdUserPayload?.id,
        name: fullName,
        email: createdUserPayload?.email || email,
        role: createdUserPayload?.role || role,
        organization_id: createdUserPayload?.organizationId || createdUserPayload?.organization_id || organizationId,
        created_at: createdUserPayload?.createdAt || createdUserPayload?.created_at || new Date().toISOString(),
        password_changed: Boolean(createdUserPayload?.passwordChangedAt || createdUserPayload?.password_changed_at),
        temp_password: tempPassword,
      };
    } catch (error: any) {
      console.error('❌ Failed to create user:', error);
      throw error;
    }
  }

  async updateUser(id: string | number, data: any): Promise<User> {
    const idStr = String(id);
    try {
      await this.ensureToken();
      // Transform frontend fields to API shape
      const body: any = {};
      if (data.name) {
        const nameParts = data.name.trim().split(/\s+/).filter(Boolean);
        body.first_name = nameParts[0] || '';
        body.last_name = nameParts.slice(1).join(' ').trim() || '.';
      }
      if (data.first_name !== undefined) body.first_name = data.first_name;
      if (data.last_name !== undefined) body.last_name = data.last_name;
      if (data.firstName !== undefined) body.first_name = data.firstName;
      if (data.lastName !== undefined) body.last_name = data.lastName;
      if (data.email !== undefined) body.email = data.email;
      if (data.organization_id !== undefined) body.organization_id = data.organization_id;
      if (data.organizationId !== undefined) body.organization_id = data.organizationId;

      const response = await apiService.apiRequest(API_ENDPOINTS.USERS.UPDATE(idStr), {
        method: 'PUT',
        body,
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to update user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ User ${idStr} updated in database, cache cleared`);
      return response.data;
    } catch (error: any) {
      console.error(`❌ Failed to update user ${idStr}:`, error);
      throw error;
    }
  }

  async deleteUser(id: string | number): Promise<void> {
    const idStr = String(id);
    try {
      await this.ensureToken();
      console.log(`🗑️ Deleting user ${idStr} from database`);
      const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.USERS.DELETE(idStr)), {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete user');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ User ${idStr} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete user ${idStr}:`, error);
      throw error;
    }
  }

  /**
   * ========================================================================
   * SUPPLIERS API
   * ========================================================================
   */

  async getSuppliers(): Promise<any[]> {
    try {
      await this.ensureToken();
      
      // If redirect is in progress, return empty array immediately
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect in progress, skipping suppliers fetch');
        return [];
      }

      console.log('📖 Fetching suppliers from unified API...');

      const urlWithParams = `${buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.SUPPLIERS.LIST)}?limit=100&page=1`;
      
      // Verify token is set before making request
      const currentToken = apiService.getToken();
      if (!currentToken) {
        console.error('❌ No token available for suppliers request');
        console.error('❌ This indicates ensureToken() did not load a token from storage');
        console.error('❌ User may need to log in again');
        
        // Try one more time to load token directly
        try {
          const AsyncStorage = await import('@react-native-async-storage/async-storage');
          const directToken = await AsyncStorage.default.getItem('token') || 
                             await AsyncStorage.default.getItem('access_token');
          if (directToken) {
            console.log('🔑 Found token in storage, setting it now');
            apiService.setToken(directToken);
            const verifyToken = apiService.getToken();
            if (verifyToken) {
              console.log('✅ Token successfully set after direct load');
            } else {
              console.error('❌ Token still not set after direct load - API service issue');
              return [];
            }
          } else {
            console.error('❌ No token found in AsyncStorage - user must log in');
            return [];
          }
        } catch (storageError) {
          console.error('❌ Failed to load token from storage:', storageError);
          return [];
        }
      }
      
      // Double-check token is still available
      const finalToken = apiService.getToken();
      if (!finalToken) {
        console.error('❌ Token lost between checks - cannot proceed');
        return [];
      }
      
      console.log('🔑 Token verified before request:', {
        hasToken: !!finalToken,
        tokenLength: finalToken.length,
        tokenPreview: finalToken.substring(0, 20) + '...',
      });
      
      const response = await apiService.request(urlWithParams, {
        method: 'GET',
        cache: true,
        skipRedirectOn401: true, // Don't auto-redirect on auth failures - handle gracefully
      });
      
      // Log response details for debugging
      console.log('📦 Supplier API Response Status:', response.status);
      console.log('📦 Supplier API Response Success:', response.success);
      if (response.data && typeof response.data === 'object') {
        console.log('📦 Supplier API Response Keys:', Object.keys(response.data));
      }

      // Handle 401 authentication errors
      // With skipRedirectOn401, we handle this gracefully without redirecting
      if (response.status === 401 || (response.error && response.error.includes('authentication'))) {
        console.warn('⚠️ Authentication failed for suppliers request');
        console.warn('⚠️ Returning empty array instead of redirecting (skipRedirectOn401 is set)');
        return [];
      }

      if (!response.success) {
        console.warn('⚠️ Failed to fetch suppliers:', response.error || response.status);
        return [];
      }

      // Check if we got an HTML response instead of JSON
      // Be very conservative - only trigger on clear indicators of login page
      const payload = response.data;
      const hasHtmlContent = payload && typeof payload === 'object' && 
        payload.html && 
        typeof payload.html === 'string' && 
        payload.html.length > 1000 && // HTML should be substantial
        (payload.html.includes('<!DOCTYPE html>') || payload.html.includes('<html>')) &&
        (payload.html.includes('Sign In') || payload.html.includes('login') || payload.html.includes('password'));
      
      const hasLoginForm = payload && typeof payload === 'object' && 
        payload.form && 
        payload.form.fields && 
        payload.form.fields.login &&
        payload.form.fields.password;
      
      // Only treat as HTML login page if we have substantial HTML content AND login form
      // This prevents false positives on valid JSON responses
      if (hasHtmlContent && hasLoginForm) {
        console.warn('⚠️ Received HTML login page instead of JSON. Authentication may have failed.');
        console.warn('⚠️ Response keys:', Object.keys(payload));
        console.warn('⚠️ HTML length:', payload.html?.length || 0);
        console.warn('⚠️ This usually means:');
        console.warn('   1. Authentication token is invalid or expired');
        console.warn('   2. The endpoint requires different authentication');
        console.warn('   3. Request is being routed incorrectly');
        console.warn('⚠️ Returning empty array instead of redirecting to prevent app disruption.');
        // Clear cache for this URL to prevent serving cached HTML
        apiService.clearCache();
        // Don't call handleAuthFailure() - just return empty array
        // The user can still use other parts of the app
        return [];
      }

      // For suppliers, we need both data and pagination, so don't unwrap yet
      // extractListResponse will handle the structure
      console.log('📦 Raw API response payload:', JSON.stringify(payload, null, 2));
      console.log('📦 Payload type:', typeof payload);
      console.log('📦 Payload keys:', payload ? Object.keys(payload) : 'null');
      console.log('📦 Payload.data:', payload?.data);
      console.log('📦 Payload.pagination:', payload?.pagination);
      
      const { items: initialItems, total, next } = this.extractListResponse(payload);
      console.log('📦 Extracted items:', initialItems?.length || 0);
      console.log('📦 Extracted total:', total);
      console.log('📦 Extracted next:', next);

      console.log(`✅ Loaded ${initialItems.length} of ${total} suppliers from unified API`);

      const suppliers: any[] = Array.isArray(initialItems) ? [...initialItems] : [];

      if (typeof next === 'string' && next.length > 0 && suppliers.length < total) {
        console.log(`📄 Additional supplier pages detected (remaining ${total - suppliers.length}). Fetching...`);

        let nextUrl: string | undefined = next;
        let page = 2;

        while (nextUrl && suppliers.length < total) {
          const absoluteUrl = nextUrl.startsWith('http')
            ? nextUrl
            : buildUrl(API_CONFIG.BASE_URL, nextUrl);

          try {
            const nextResponse = await apiService.request(absoluteUrl, {
              method: 'GET',
              cache: true,
            });

            if (!nextResponse.success) {
              console.warn(`⚠️ Failed to fetch supplier page ${page}:`, nextResponse.error);
              break;
            }

            const nextPayload = this.unwrapPayload(nextResponse.data);
            const { items, next: newNext } = this.extractListResponse(nextPayload);

            if (Array.isArray(items) && items.length > 0) {
              suppliers.push(...items);
              console.log(`📄 Page ${page}: Loaded ${items.length} suppliers (${suppliers.length}/${total})`);
            } else {
              console.warn(`⚠️ Page ${page} returned no supplier items`);
              break;
            }

            nextUrl = newNext;
            page++;
          } catch (error) {
            console.error(`❌ Failed to fetch supplier page ${page}:`, error);
            break;
          }
        }
      }

      if (suppliers.length === 0) {
        console.log('ℹ️ No suppliers found in database for current user/space.');
        console.log('ℹ️ This is normal if no suppliers have been created yet.');
        console.log('ℹ️ Payload structure:', {
          hasData: !!payload,
          payloadKeys: payload ? Object.keys(payload) : [],
          count: payload?.count,
          resultsLength: payload?.results?.length || 0,
        });
      } else {
        console.log('📦 First supplier sample:', JSON.stringify(suppliers[0], null, 2));
      }

      return suppliers;
    } catch (error) {
      // If it's an AuthenticationError, don't log as error - redirect is handling it
      if (error instanceof AuthenticationError) {
        console.log('🚪 Authentication required, redirecting to login');
        return [];
      }
      console.error('❌ Failed to fetch suppliers:', error);
      return [];
    }
  }

  /**
   * Create a minimal supplier for add-to-shopping flow.
   * Uses FastAPI SupplierCreate: name (required), optional contact/notes.
   */
  async createSupplierSimple(data: { name: string; notes?: string }): Promise<{ id: string }> {
    await this.ensureToken();
    const body = { name: data.name.trim(), notes: data.notes || null };
    const response = await apiService.apiRequest(API_ENDPOINTS.SUPPLIERS.CREATE, {
      method: 'POST',
      body,
    });
    if (!response.success) {
      throw new Error(response.error || 'Failed to create supplier');
    }
    apiService.clearCache();
    const d = response.data;
    return { id: String(d?.id ?? d?.pk ?? d) };
  }

  async createSupplier(data: any): Promise<any> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating supplier in database:', data.name);

      // First create supplier without logo
      const response = await apiService.apiRequest(API_ENDPOINTS.SUPPLIERS.CREATE, {
        method: 'POST',
        body: {
          name: data.name,
          description: data.notes || '',
          // Don't send logo_uri here - we'll upload it separately
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create supplier');
      }

      // Check if we got an HTML response instead of JSON
      // Only trigger if we have actual HTML content
      const responseData = response.data;
      const hasHtmlContent = responseData && typeof responseData === 'object' && 
        responseData.html && 
        typeof responseData.html === 'string' && 
        (responseData.html.includes('<!DOCTYPE html>') || responseData.html.includes('Sign In') || responseData.html.includes('login'));
      
      const hasLoginForm = responseData && typeof responseData === 'object' && 
        responseData.form && 
        responseData.form.fields && 
        responseData.form.fields.login;
      
      if (hasHtmlContent || (hasLoginForm && responseData.html)) {
        console.error('❌ Received HTML login page instead of JSON when creating supplier.');
        console.error('❌ This means authentication failed or the endpoint is wrong.');
        console.error('❌ Response keys:', Object.keys(responseData));
        throw new Error('Authentication failed. Please log in again.');
      }

      const supplier = responseData;
      console.log('✅ Supplier created in database:', supplier.id);

      // If there's a logo URI (local file), upload it
      if (data.logo_uri && data.logo_uri.startsWith('file://')) {
        try {
          console.log('📤 Uploading supplier logo...');
          const uploadedLogo = await this.uploadSupplierLogo(supplier.id, data.logo_uri);
          supplier.logoUri = uploadedLogo.logo_url;
          console.log('✅ Logo uploaded:', uploadedLogo.logo_url);
        } catch (logoError) {
          console.error('⚠️ Failed to upload logo:', logoError);
          // Don't fail the whole operation if logo upload fails
        }
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ Supplier creation complete, cache cleared');
      return supplier;
    } catch (error) {
      console.error('❌ Failed to create supplier:', error);
      throw error;
    }
  }

  /**
   * Upload a logo image for a supplier
   */
  async uploadSupplierLogo(supplierId: string, localImageUri: string): Promise<{ logo_url: string; supplier: any }> {
    await this.ensureToken();
    console.log('📤 Uploading logo for supplier:', supplierId);

    // Create form data for file upload
    const formData = new FormData();
    
    // Get filename from URI
    const filename = localImageUri.split('/').pop() || 'logo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    // Append file to form data
    formData.append('file', {
      uri: localImageUri,
      name: filename,
      type: type,
    } as any);

    const endpoint = API_ENDPOINTS.SUPPLIERS.LOGO_UPLOAD(String(supplierId));
    console.log('📤 Upload endpoint:', endpoint);

    const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, endpoint), {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to upload logo');
    }

    console.log('✅ Logo uploaded successfully:', response.data);
    return response.data;
  }

  /**
   * Get a single supplier by ID with accounts (for detail screen and linked accounts).
   */
  async getSupplierDetail(supplierId: string | number): Promise<any> {
    try {
      await this.ensureToken();
      const id = String(supplierId);
      const response = await apiService.apiRequest(API_ENDPOINTS.SUPPLIERS.DETAIL(id), { method: 'GET' });
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch supplier');
      }
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to fetch supplier detail:', error);
      throw error;
    }
  }

  async updateSupplier(id: string | number, data: any): Promise<any> {
    try {
      await this.ensureToken();
      const supplierId = String(id);

      if (!supplierId || supplierId.trim() === '') {
        throw new Error('Invalid supplier ID');
      }

      console.log(`🔧 Updating supplier ${supplierId} in database:`, data.name);
      
      const body: any = {};
      if (data.name) body.name = data.name;
      if (data.notes !== undefined) body.description = data.notes;
      if (data.description !== undefined) body.description = data.description;
      if (data.opening_hours !== undefined) body.opening_hours = data.opening_hours;
      if (data.logo_uri !== undefined) body.logo_uri = data.logo_uri;
      if (data.color !== undefined) body.color = data.color;
      
      const response = await apiService.apiRequest(API_ENDPOINTS.SUPPLIERS.UPDATE(String(supplierId)), {
        method: 'PUT',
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

      const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.SUPPLIERS.DELETE(supplierId)), {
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
      const supplierId = data.supplierId ?? data.supermarket ?? data.supermarket_id ?? data.supplier_id;
      const locationId = data.locationId ?? data.site ?? data.site_id ?? data.location_id;
      console.log('🔨 Creating supplier account in database:', { supplierId, locationId, accountNumber: data.accountNumber ?? data.account_number });

      if (!supplierId) {
        throw new Error('Supplier is required to create an account');
      }

      if (!locationId) {
        throw new Error('Location/Site is required to create an account');
      }

      const response = await apiService.apiRequest(
        API_ENDPOINTS.SUPPLIERS.ACCOUNTS(String(supplierId)),
        {
          method: 'POST',
          body: {
            location_id: locationId,
            account_number: data.accountNumber ?? data.account_number ?? data.account_barcode ?? null,
            barcode_encoding: data.barcodeEncoding ?? data.barcode_encoding ?? 'CODE128',
            credit_terms: data.creditTerms ?? data.payment_terms ?? data.credit_terms ?? null,
            is_active: data.isActive ?? data.is_active ?? true,
          },
        }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to create supplier account');
      }

      apiService.clearCache();
      console.log('✅ Supplier account created in database, cache cleared');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to create supplier account:', error);
      throw error;
    }
  }

  async deleteSupplierAccount(supplierId: string | number, accountId: string | number): Promise<void> {
    try {
      await this.ensureToken();
      const sId = String(supplierId);
      const aId = String(accountId);
      const response = await apiService.apiRequest(
        API_ENDPOINTS.SUPPLIERS.ACCOUNT(sId, aId),
        { method: 'DELETE' }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete supplier account');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Supplier account ${aId} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete supplier account ${accountId}:`, error);
      throw error;
    }
  }

  async getSites(): Promise<any[]> {
    await this.ensureToken();
    console.log('Loading locations (sites) from API...');

    const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.LOCATIONS.LIST), {
      method: 'GET',
    });

    if (!response.success) {
      console.error('Failed to load sites:', response.error);
      return [];
    }

    const sites = Array.isArray(response.data) ? response.data : (response.data?.locations ?? response.data?.results ?? []);
    console.log(`✅ Loaded ${sites.length} sites from database`);
    return sites;
  }

  async getSite(siteId: string): Promise<any> {
    await this.ensureToken();
    const response = await apiService.request(buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.LOCATIONS.DETAIL(siteId)), {
      method: 'GET',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to load site');
    }

    return response.data;
  }

  async createSite(siteData: any): Promise<any> {
    await this.ensureToken();
    const rawAddress = typeof siteData.address === 'string' ? siteData.address : (siteData.address?.raw ?? '');
    const address = {
      raw: rawAddress,
      country: siteData.country ?? '',
      region: siteData.region ?? '',
      city: siteData.city ?? '',
      postalCode: siteData.postalCode ?? siteData.postal_code ?? '',
    };
    const response = await apiService.apiRequest(API_ENDPOINTS.LOCATIONS.CREATE, {
      method: 'POST',
      body: { name: siteData.name, address },
    });

    if (!response.success) {
      console.error('Failed to create site:', response.error);
      throw new Error(response.error || 'Failed to create site');
    }

    console.log(`✅ Site created successfully with ID: ${response.data?.id}`);
    return response.data;
  }

  async updateSite(siteId: string, siteData: {
    name?: string;
    address?: Record<string, unknown>;
    phone?: string;
    email?: string;
    isActive?: boolean;
  }): Promise<any> {
    await this.ensureToken();
    const body: Record<string, unknown> = {};
    if (siteData.name !== undefined) body.name = siteData.name;
    if (siteData.address !== undefined) body.address = siteData.address;
    if (siteData.phone !== undefined) body.phone = siteData.phone;
    if (siteData.email !== undefined) body.email = siteData.email;
    if (siteData.isActive !== undefined) body.isActive = siteData.isActive;
    const response = await apiService.apiRequest(API_ENDPOINTS.LOCATIONS.UPDATE(siteId), {
      method: 'PUT',
      body,
    });

    if (!response.success) {
      console.error('Failed to update site:', response.error);
      throw new Error(response.error || 'Failed to update site');
    }

    return response.data;
  }

  async getTaxRates(countryCode?: string, regionCode?: string): Promise<any[]> {
    if (!countryCode) return [];
    try {
      await this.ensureToken();
      const params = new URLSearchParams({ country: countryCode });
      if (regionCode) params.set('region', regionCode);
      const response = await apiService.request(
        buildUrl(API_CONFIG.BASE_URL, `${API_ENDPOINTS.TAX_RATES}?${params.toString()}`),
        { method: 'GET' }
      );
      if (!response.success) return [];
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      console.error('Failed to load tax rates:', error);
      return [];
    }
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
   * LOCATION USER MANAGEMENT
   * ========================================================================
   */

  async getLocationUsers(locationId: string): Promise<any[]> {
    await this.ensureToken();
    console.log(`📖 Fetching users for location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/users`),
      { method: 'GET' }
    );

    if (!response.success) {
      console.warn('⚠️ Failed to fetch location users:', response.error);
      return [];
    }

    return Array.isArray(response.data) ? response.data : [];
  }

  async assignUserToLocation(locationId: string, userId: string): Promise<any> {
    await this.ensureToken();
    console.log(`🔨 Assigning user ${userId} to location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/users/${userId}`),
      { method: 'POST' }
    );

    if (!response.success) {
      throw new Error(response.error || 'Failed to assign user to location');
    }

    apiService.clearCache();
    console.log(`✅ User ${userId} assigned to location ${locationId}`);
    return response.data;
  }

  async removeUserFromLocation(locationId: string, userId: string): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Removing user ${userId} from location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/users/${userId}`),
      { method: 'DELETE' }
    );

    if (!response.success) {
      throw new Error(response.error || 'Failed to remove user from location');
    }

    apiService.clearCache();
    console.log(`✅ User ${userId} removed from location ${locationId}`);
  }

  /**
   * ========================================================================
   * LOCATION SUPPLIER MANAGEMENT
   * ========================================================================
   */

  async getLocationSuppliers(locationId: string): Promise<any[]> {
    await this.ensureToken();
    console.log(`📖 Fetching suppliers for location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/suppliers`),
      { method: 'GET' }
    );

    if (!response.success) {
      console.warn('⚠️ Failed to fetch location suppliers:', response.error);
      return [];
    }

    return Array.isArray(response.data) ? response.data : [];
  }

  async addSupplierToLocation(locationId: string, supplierId: string): Promise<any> {
    await this.ensureToken();
    console.log(`🔨 Adding supplier ${supplierId} to location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/suppliers/${supplierId}`),
      { method: 'POST' }
    );

    if (!response.success) {
      throw new Error(response.error || 'Failed to add supplier to location');
    }

    apiService.clearCache();
    console.log(`✅ Supplier ${supplierId} added to location ${locationId}`);
    return response.data;
  }

  async removeSupplierFromLocation(locationId: string, supplierId: string): Promise<void> {
    await this.ensureToken();
    console.log(`🗑️ Removing supplier ${supplierId} from location ${locationId}...`);
    
    const response = await apiService.request(
      buildUrl(API_CONFIG.BASE_URL, `/api/v1/locations/${locationId}/suppliers/${supplierId}`),
      { method: 'DELETE' }
    );

    if (!response.success) {
      throw new Error(response.error || 'Failed to remove supplier from location');
    }

    apiService.clearCache();
    console.log(`✅ Supplier ${supplierId} removed from location ${locationId}`);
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

      const baseUrl = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.REPORTS.SUMMARY);
      const url = `${baseUrl}?${queryParams.toString()}`;

      const response = await apiService.request(url, {
        method: 'GET',
        cache: true,
      });

      return this.unwrapPayload(response.data);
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

      const baseUrl = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.REPORTS.SUMMARY);
      const url = `${baseUrl}?${queryParams.toString()}`;

      const response = await apiService.request(url, {
        method: 'GET',
        cache: true,
      });

      return this.unwrapPayload(response.data);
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

      const baseUrl = buildUrl(API_CONFIG.BASE_URL, '/api/v1/reports/summary');
      const url = `${baseUrl}?${queryParams.toString()}`;

      const response = await apiService.request(url, {
        method: 'GET',
        cache: true,
      });

      return this.unwrapPayload(response.data);
    } catch (error) {
      console.error('Failed to fetch supplier performance:', error);
      return [];
    }
  }
}

const backendAPIService = new BackendAPIService();
export default backendAPIService;

