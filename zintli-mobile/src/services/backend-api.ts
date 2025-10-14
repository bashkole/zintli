/**
 * Backend API Service - Database-Connected Version
 * This service makes REAL API calls to Django backend (PostgreSQL database)
 * Replaces the AsyncStorage-based backend.ts
 */

import apiService from './api';
import { API_ENDPOINTS } from '../config/api';
import { Organization, User, Ingredient, Recipe, ShoppingList } from './backend';

class BackendAPIService {
  /**
   * Ensure token is loaded from AsyncStorage before API calls
   */
  private async ensureToken(): Promise<void> {
    // Check if token is already set in apiService
    if (apiService.getToken()) {
      return; // Token already loaded
    }
    
    // Load token from AsyncStorage
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('access_token');
      
      if (token) {
        apiService.setToken(token);
        console.log('🔑 Token loaded from storage');
      } else {
        console.warn('⚠️ No token found in storage');
      }
    } catch (error) {
      console.error('❌ Failed to load token from storage:', error);
    }
  }

  /**
   * ========================================================================
   * INGREDIENTS (Django Food API)
   * ========================================================================
   */

  async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'>): Promise<Ingredient> {
    await this.ensureToken(); // Load token before API call
    console.log('🔨 Creating ingredient in database:', data.name);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.CREATE, {
      method: 'POST',
      body: {
        name: data.name,
        // Map mobile app fields to Django Food model
        // Django expects: name, recipe (nullable), food_onhand, food_shopping, supermarket_category
      },
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to create ingredient');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log('✅ Ingredient created in database, cache cleared');
    return response.data;
  }

  async getIngredients(): Promise<Ingredient[]> {
    await this.ensureToken();
    console.log('📖 Fetching ingredients from database...');
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.LIST, {
      method: 'GET',
      cache: true,
    });

    if (!response.success) {
      console.warn('⚠️ Failed to fetch ingredients');
      return [];
    }

    // Django returns paginated results: { count, results: [...] }
    const ingredients = response.data?.results || response.data || [];
    console.log(`✅ Loaded ${ingredients.length} ingredients from database`);
    return Array.isArray(ingredients) ? ingredients : [];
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
    return response.data;
  }

  async updateIngredient(id: number, data: Partial<Ingredient>): Promise<Ingredient> {
    await this.ensureToken();
    console.log(`🔨 Updating ingredient ${id} in database`);
    
    const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.UPDATE(id), {
      method: 'PATCH',
      body: data,
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to update ingredient');
    }

    // CRITICAL: Clear cache so next GET returns fresh data
    apiService.clearCache();
    console.log(`✅ Ingredient ${id} updated, cache cleared`);
    return response.data;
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
      console.warn('⚠️ Failed to fetch shopping lists');
      return [];
    }

    // Django returns paginated results: { count, results: [...] }
    const lists = response.data?.results || response.data || [];
    console.log(`✅ Loaded ${lists.length} shopping lists from database`);
    return Array.isArray(lists) ? lists : [];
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
   * ORGANIZATIONS (Django Space API)
   * ========================================================================
   */

  async getOrganizations(): Promise<Organization[]> {
    try {
      await this.ensureToken();
      console.log('📖 Fetching organizations (Spaces) from database...');
      
      const response = await apiService.djangoRequest('/api/space/', {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch organizations');
        return [];
      }

      // Django returns paginated results: { count, results: [...] }
      const orgs = response.data?.results || response.data || [];
      console.log(`✅ Loaded ${orgs.length} organizations from database`);
      return Array.isArray(orgs) ? orgs : [];
    } catch (error) {
      console.error('❌ Failed to fetch organizations:', error);
      return [];
    }
  }

  async createOrganization(name: string, type: string): Promise<Organization> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating organization (Space) in database:', name);
      
      const response = await apiService.djangoRequest('/api/space/', {
        method: 'POST',
        body: {
          name: name,
          // Django Space doesn't have 'type' field, but we can store in description
          message: type,
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create organization');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log('✅ Organization created in database, cache cleared');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create organization:', error);
      throw error;
    }
  }

  async deleteOrganization(id: number): Promise<void> {
    try {
      await this.ensureToken();
      console.log(`🗑️ Deleting organization (Space) ${id} from database`);
      
      const response = await apiService.djangoRequest(`/api/space/${id}/`, {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete organization');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Organization ${id} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete organization ${id}:`, error);
      throw error;
    }
  }

  async getUsers(): Promise<User[]> {
    try {
      await this.ensureToken();
      console.log('📖 Fetching users from database...');
      
      const response = await apiService.djangoRequest('/api/user/', {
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
      
      const response = await apiService.djangoRequest('/api/user/create_user/', {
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
      
      const response = await apiService.djangoRequest(`/api/user/${id}/`, {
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
      
      const response = await apiService.djangoRequest(`/api/user/${id}/`, {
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
      
      const response = await apiService.djangoRequest('/api/supermarket/', {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch suppliers');
        return [];
      }

      // Django returns paginated results: { count, results: [...] }
      const suppliers = response.data?.results || response.data || [];
      console.log(`✅ Loaded ${suppliers.length} suppliers from database`);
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
      
      const response = await apiService.djangoRequest('/api/supermarket/', {
        method: 'POST',
        body: {
          name: data.name,
          description: data.notes || '',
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
      
      const response = await apiService.djangoRequest(`/api/supermarket/${id}/`, {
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

  async deleteSupplier(id: number): Promise<void> {
    try {
      await this.ensureToken();
      console.log(`🗑️ Deleting supplier ${id} from database`);
      
      const response = await apiService.djangoRequest(`/api/supermarket/${id}/`, {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete supplier');
      }

      // CRITICAL: Clear cache so next GET returns fresh data
      apiService.clearCache();
      console.log(`✅ Supplier ${id} deleted from database, cache cleared`);
    } catch (error: any) {
      console.error(`❌ Failed to delete supplier ${id}:`, error);
      throw error;
    }
  }

  async getSupplierAccounts(supplierId?: number): Promise<any[]> {
    try {
      await this.ensureToken();
      const url = supplierId 
        ? `/api/supplier-account/?supermarket=${supplierId}`
        : '/api/supplier-account/';
      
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
      console.log('📋 Accounts data:', accounts);
      return Array.isArray(accounts) ? accounts : [];
    } catch (error) {
      console.error('❌ Failed to fetch supplier accounts:', error);
      return [];
    }
  }

  async createSupplierAccount(data: any): Promise<any> {
    try {
      await this.ensureToken();
      console.log('🔨 Creating supplier account in database:', data.account_number);
      
      const response = await apiService.djangoRequest('/api/supplier-account/', {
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
      
      const response = await apiService.djangoRequest(`/api/supplier-account/${id}/`, {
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
    
    const response = await apiService.djangoRequest('/api/site/', {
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
}

const backendAPIService = new BackendAPIService();
export default backendAPIService;

