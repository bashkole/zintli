/**
 * Backend API Integration
 * Handles organization and user management with persistent storage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './api';
import { API_ENDPOINTS, API_CONFIG, buildUrl } from '../config/api';

export interface Organization {
  id?: number;
  name: string;
  type: string;
  created_at?: string;
  sites_count?: number;
  users_count?: number;
  recipes_count?: number;
  vat_high?: number;
  vat_low?: number;
}

export interface User {
  id?: number;
  name: string;
  email: string;
  role: string;
  organization_id: number;  // REQUIRED - user must belong to an organization
  temp_password?: string;
  password_changed?: boolean;
  created_at?: string;
}

export interface ProductVariant {
  id?: number;
  barcode: string;
  size: string;  // "330ml", "500ml", "1L"
  price: number;
  supplier_sku?: string;
}

export interface Ingredient {
  id?: number;
  name: string;
  category: string;
  preferred_unit: string;
  barcode?: string;  // Main barcode for the ingredient
  conversion?: {
    base_quantity: number;
    base_unit: string;
    equivalent_quantity: number;
    equivalent_unit: string;
  };
  supplier?: {
    id?: number;
    name: string;
    pack_size: number;
    pack_unit: string;
    cost_per_pack: number;
    unit_cost: number;
    calculated_unit_cost?: number;
    usable_unit_cost?: number;
    yield_percent?: number;
    color?: string;
  };
  tax_type: 'high' | 'low' | 'none';
  nutritional_values?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    fiber?: number;
    sodium?: number;
  };
  upc?: string;  // For products without barcodes
  variants?: ProductVariant[];  // Multiple barcodes/sizes/prices
  created_at?: string;
}

export interface Recipe {
  id?: number;
  name: string;
  description?: string;
  yield: {
    quantity: number;
    unit: string;
    equivalents?: Array<{ quantity: number; unit: string; }>;
  };
  prep_time?: number;
  cook_time?: number;
  ingredients: Array<{
    ingredient_id?: number;
    name: string;
    quantity: number;
    unit: string;
  }>;
  instructions?: string[];
  tags?: string[];
  cost_per_serving?: number;
  nutritional_values?: {
    per_serving: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
      sodium: number;
    };
    total: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
      sodium: number;
    };
  };
  created_at?: string;
}

export interface ShoppingList {
  id?: number;
  name: string;
  supplier: string;
  items: number;
  status: 'draft' | 'submitted' | 'approved';
  created_at?: string;
}

class BackendService {
  // Persistent storage keys
  private static readonly STORAGE_KEYS = {
    ORGANIZATIONS: '@zintli_organizations',
    USERS: '@zintli_users',
    INGREDIENTS: '@zintli_ingredients',
    RECIPES: '@zintli_recipes',
    SHOPPING_LISTS: '@zintli_shopping_lists',
  };

  // In-memory cache
  private organizations: Organization[] = [];
  private users: User[] = [];
  private ingredients: Ingredient[] = [];
  private recipes: Recipe[] = [];
  private shoppingLists: ShoppingList[] = [];
  private initialized: boolean = false;

  /**
   * Initialize storage with default data if empty
   */
  private async initialize() {
    if (this.initialized) return;

    try {
      // Load organizations
      const orgsData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.ORGANIZATIONS);
      if (orgsData) {
        this.organizations = JSON.parse(orgsData);
      } else {
        // Initialize with empty array - no mock data
        this.organizations = [];
        await this.saveOrganizations();
      }

      // Load users
      const usersData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.USERS);
      if (usersData) {
        this.users = JSON.parse(usersData);
      } else {
        // Initialize with empty array - no mock data
        this.users = [];
        await this.saveUsers();
      }

      // Load ingredients
      const ingredientsData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.INGREDIENTS);
      if (ingredientsData) {
        this.ingredients = JSON.parse(ingredientsData);
      } else {
        this.ingredients = [];
        await this.saveIngredients();
      }

      // Load recipes
      const recipesData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.RECIPES);
      if (recipesData) {
        this.recipes = JSON.parse(recipesData);
      } else {
        this.recipes = [];
        await this.saveRecipes();
      }

      // Load shopping lists
      const listsData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.SHOPPING_LISTS);
      if (listsData) {
        this.shoppingLists = JSON.parse(listsData);
      } else {
        this.shoppingLists = [];
        await this.saveShoppingLists();
      }

      this.initialized = true;
      console.log('✅ Backend service initialized with persistent storage');
      console.log('   Organizations:', this.organizations.length);
      console.log('   Users:', this.users.length);
      console.log('   Ingredients:', this.ingredients.length);
      console.log('   Recipes:', this.recipes.length);
      console.log('   Shopping Lists:', this.shoppingLists.length);
    } catch (error) {
      console.error('Failed to initialize backend service:', error);
      this.initialized = true; // Continue with empty arrays
    }
  }

  private unwrapPayload<T>(payload: any): T {
    if (payload && typeof payload === 'object' && payload !== null && 'data' in payload) {
      return (payload as { data: T }).data;
    }

    return payload as T;
  }

  /**
   * Save organizations to storage
   */
  private async saveOrganizations() {
    try {
      await AsyncStorage.setItem(
        BackendService.STORAGE_KEYS.ORGANIZATIONS,
        JSON.stringify(this.organizations)
      );
      console.log('💾 Organizations saved:', this.organizations.length);
    } catch (error) {
      console.error('Failed to save organizations:', error);
    }
  }

  /**
   * Save users to storage
   */
  private async saveUsers() {
    try {
      await AsyncStorage.setItem(
        BackendService.STORAGE_KEYS.USERS,
        JSON.stringify(this.users)
      );
      console.log('💾 Users saved:', this.users.length);
    } catch (error) {
      console.error('Failed to save users:', error);
    }
  }

  /**
   * Save ingredients to storage
   */
  private async saveIngredients() {
    try {
      await AsyncStorage.setItem(
        BackendService.STORAGE_KEYS.INGREDIENTS,
        JSON.stringify(this.ingredients)
      );
      console.log('💾 Ingredients saved:', this.ingredients.length);
    } catch (error) {
      console.error('Failed to save ingredients:', error);
    }
  }

  /**
   * Save recipes to storage
   */
  private async saveRecipes() {
    try {
      await AsyncStorage.setItem(
        BackendService.STORAGE_KEYS.RECIPES,
        JSON.stringify(this.recipes)
      );
      console.log('💾 Recipes saved:', this.recipes.length);
    } catch (error) {
      console.error('Failed to save recipes:', error);
    }
  }

  /**
   * Save shopping lists to storage
   */
  private async saveShoppingLists() {
    try {
      await AsyncStorage.setItem(
        BackendService.STORAGE_KEYS.SHOPPING_LISTS,
        JSON.stringify(this.shoppingLists)
      );
      console.log('💾 Shopping lists saved:', this.shoppingLists.length);
    } catch (error) {
      console.error('Failed to save shopping lists:', error);
    }
  }

  /**
   * Create Organization
   */
  async createOrganization(name: string, type: string): Promise<Organization | null> {
    await this.initialize();
    console.log('Creating organization:', { name, type });
    
    try {
      const newOrg: Organization = {
        id: Date.now(),
        name,
        type,
        created_at: new Date().toISOString(),
        sites_count: 0,
        users_count: 0,
        recipes_count: 0,
      };
      
      this.organizations.push(newOrg);
      await this.saveOrganizations();
      
      console.log('✅ Organization created:', newOrg);
      return newOrg;
    } catch (error) {
      console.error('Failed to create organization:', error);
      return null;
    }
  }

  /**
   * Create User - MUST have organization
   */
  async createUser(name: string, email: string, role: string, organizationId: number): Promise<User | null> {
    await this.initialize();
    console.log('Creating user:', { name, email, role, organizationId });
    
    try {
      // Validate organization exists
      const orgExists = this.organizations.find(org => org.id === organizationId);
      if (!orgExists) {
        throw new Error('Organization does not exist. Please create an organization first.');
      }
      
      // Validate email is unique
      const emailExists = this.users.find(user => user.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        throw new Error(`Email "${email}" is already in use. Please use a different email.`);
      }
      
      // Generate temporary password
      const tempPassword = this.generateTempPassword();
      
      const newUser: User = {
        id: Date.now(),
        name,
        email,
        role,
        organization_id: organizationId,
        temp_password: tempPassword,
        password_changed: false,
        created_at: new Date().toISOString(),
      };
      
      this.users.push(newUser);
      await this.saveUsers();
      
      // Update organization user count
      const org = this.organizations.find(o => o.id === organizationId);
      if (org) {
        org.users_count = (org.users_count || 0) + 1;
        await this.saveOrganizations();
      }
      
      // Send welcome email
      await this.sendWelcomeEmail(newUser, tempPassword, orgExists.name);
      
      console.log('✅ User created:', newUser);
      return newUser;
    } catch (error: any) {
      console.error('Failed to create user:', error);
      throw error;
    }
  }

  /**
   * Generate temporary password
   */
  private generateTempPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  /**
   * Send welcome email to new user
   */
  private async sendWelcomeEmail(user: User, tempPassword: string, orgName: string): Promise<void> {
    // TODO: Implement actual email sending via backend
    console.log('📧 Sending welcome email to:', user.email);
    console.log('Temp password:', tempPassword);
    console.log('Organization:', orgName);
    
    // This would call the backend email service:
    // await apiService.apiRequest('/api/send-email/', {
    //   method: 'POST',
    //   body: {
    //     to: user.email,
    //     subject: `Welcome to ${orgName}`,
    //     template: 'welcome',
    //     context: { name: user.name, temp_password: tempPassword, org_name: orgName }
    //   }
    // });
  }

  /**
   * Create Ingredient with tax
   */
  async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'>): Promise<Ingredient> {
    try {
      console.log('🔨 Creating ingredient via API:', data.name);
      
      const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.CREATE, {
        method: 'POST',
        body: {
          name: data.name,
          category: data.category,
          // Map to API (FastAPI) model fields
        },
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to create ingredient');
      }

      console.log('✅ Ingredient created in database:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create ingredient:', error);
      throw error;
    }
  }

  /**
   * Get all ingredients
   */
  async getIngredients(): Promise<Ingredient[]> {
    try {
      console.log('📖 Fetching ingredients from API...');
      
      const response = await apiService.apiRequest(API_ENDPOINTS.FOOD.LIST, {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch ingredients from API, returning empty array');
        return [];
      }

      console.log(`✅ Loaded ${response.data?.length || 0} ingredients from database`);
      return response.data || [];
    } catch (error) {
      console.error('❌ Failed to fetch ingredients:', error);
      return [];
    }
  }

  /**
   * Create Recipe
   */
  async createRecipe(data: Omit<Recipe, 'id' | 'created_at'>): Promise<Recipe> {
    try {
      console.log('🔨 Creating recipe via API:', data.name);
      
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
        instructions: Array.isArray(data.instructions) ? data.instructions : ['Add instructions in edit screen'],
      };
      const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.CREATE, {
        method: 'POST',
        body,
      });

      if (!response.success) {
        const err = typeof response.error === 'string' ? response.error : JSON.stringify(response.error);
        throw new Error(err || 'Failed to create recipe');
      }

      console.log('✅ Recipe created in database:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to create recipe:', error);
      throw error;
    }
  }

  /**
   * Get all recipes
   */
  async getRecipes(): Promise<Recipe[]> {
    try {
      console.log('📖 Fetching recipes from API...');
      
      const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.LIST, {
        method: 'GET',
        cache: true,
      });

      if (!response.success) {
        console.warn('⚠️ Failed to fetch recipes from API, returning empty array');
        return [];
      }

      // API returns { recipes: [...], pagination: {...} } or array / { results: [...] }
      const recipes = response.data?.recipes ?? response.data?.results ?? (Array.isArray(response.data) ? response.data : []);
      console.log(`✅ Loaded ${recipes?.length || 0} recipes from database`);
      return Array.isArray(recipes) ? recipes : [];
    } catch (error) {
      console.error('❌ Failed to fetch recipes:', error);
      return [];
    }
  }

  /**
   * Get recipe by ID
   */
  async getRecipe(id: string): Promise<Recipe | null> {
    try {
      console.log(`📖 Fetching recipe ${id} from API...`);
      
      const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.DETAIL(id), {
        method: 'GET',
      });

      if (!response.success) {
        console.warn(`⚠️ Recipe ${id} not found in database`);
        return null;
      }

      console.log(`✅ Loaded recipe ${id} from database`);
      return response.data;
    } catch (error) {
      console.error(`❌ Failed to fetch recipe ${id}:`, error);
      return null;
    }
  }

  /**
   * Update recipe
   */
  async updateRecipe(id: number, data: Partial<Recipe>): Promise<Recipe> {
    try {
      console.log(`🔨 Updating recipe ${id} via API`);
      
      const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.UPDATE(id), {
        method: 'PUT',
        body: data,
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to update recipe');
      }

      console.log(`✅ Recipe ${id} updated in database`);
      return response.data;
    } catch (error) {
      console.error(`❌ Failed to update recipe ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete recipe
   */
  async deleteRecipe(id: string): Promise<void> {
    try {
      console.log(`🗑️ Deleting recipe ${id} via API`);
      
      const response = await apiService.apiRequest(API_ENDPOINTS.RECIPES.DELETE(id), {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete recipe');
      }

      console.log(`✅ Recipe ${id} deleted from database`);
    } catch (error) {
      console.error(`❌ Failed to delete recipe ${id}:`, error);
      throw error;
    }
  }

  /**
   * Create Shopping List
   */
  async createShoppingList(data: Omit<ShoppingList, 'id' | 'created_at'>): Promise<ShoppingList> {
    await this.initialize();
    
    const newList: ShoppingList = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString(),
    };
    
    this.shoppingLists.push(newList);
    await this.saveShoppingLists();
    
    console.log('✅ Shopping list created and saved:', newList);
    return newList;
  }

  /**
   * Get all shopping lists
   */
  async getShoppingLists(): Promise<ShoppingList[]> {
    await this.initialize();
    return this.shoppingLists;
  }

  /**
   * Get shopping list by ID
   */
  async getShoppingList(id: number): Promise<ShoppingList | null> {
    await this.initialize();
    return this.shoppingLists.find(l => l.id === id) || null;
  }

  /**
   * Update shopping list status (order workflow)
   */
  async updateShoppingListStatus(id: number, status: string): Promise<any> {
    try {
      const response = await apiService.post(`/api/shopping-list-recipe/${id}/${status}/`);
      return response.data;
    } catch (error) {
      console.error('Failed to update shopping list status:', error);
      throw error;
    }
  }

  /**
   * Submit order for approval
   */
  async submitOrder(id: number): Promise<any> {
    try {
      const response = await apiService.post(`/api/shopping-list-recipe/${id}/submit/`);
      return response.data;
    } catch (error) {
      console.error('Failed to submit order:', error);
      throw error;
    }
  }

  /**
   * Approve order
   */
  async approveOrder(id: number): Promise<any> {
    try {
      const response = await apiService.post(`/api/shopping-list-recipe/${id}/approve/`);
      return response.data;
    } catch (error) {
      console.error('Failed to approve order:', error);
      throw error;
    }
  }

  /**
   * Complete order
   */
  async completeOrder(id: number): Promise<any> {
    try {
      const response = await apiService.post(`/api/shopping-list-recipe/${id}/complete/`);
      return response.data;
    } catch (error) {
      console.error('Failed to complete order:', error);
      throw error;
    }
  }

  /**
   * Cancel order
   */
  async cancelOrder(id: number, reason?: string): Promise<any> {
    try {
      const response = await apiService.post(`/api/shopping-list-recipe/${id}/cancel/`, {
        reason: reason || ''
      });
      return response.data;
    } catch (error) {
      console.error('Failed to cancel order:', error);
      throw error;
    }
  }

  /**
   * Get order attachments
   */
  async getOrderAttachments(id: number): Promise<any[]> {
    try {
      const response = await apiService.get(`/api/shopping-list-recipe/${id}/attachments/`);
      return response.data;
    } catch (error) {
      console.error('Failed to get order attachments:', error);
      throw error;
    }
  }

  /**
   * Upload order attachment
   */
  async uploadOrderAttachment(id: number, file: any, attachmentType: string, description?: string): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('attachment_type', attachmentType);
      if (description) {
        formData.append('description', description);
      }

      const response = await apiService.post(`/api/shopping-list-recipe/${id}/upload_attachment/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to upload order attachment:', error);
      throw error;
    }
  }

  /**
   * Get Organizations
   */
  async getOrganizations(): Promise<Organization[]> {
    await this.initialize();
    return this.organizations;
  }

  /**
   * Get Users
   */
  async getUsers(): Promise<User[]> {
    await this.initialize();
    return this.users;
  }

  /**
   * Delete organization (and all associated users)
   */
  async deleteOrganization(id: number): Promise<void> {
    await this.initialize();
    
    const orgIndex = this.organizations.findIndex(org => org.id === id);
    if (orgIndex === -1) {
      throw new Error('Organization not found');
    }
    
    // Delete all users in this organization
    this.users = this.users.filter(user => user.organization_id !== id);
    await this.saveUsers();
    
    // Delete organization
    this.organizations.splice(orgIndex, 1);
    await this.saveOrganizations();
    
    console.log(`✅ Organization ${id} deleted (with all users)`);
  }

  /**
   * Update user
   */
  async updateUser(id: number, data: Partial<User>): Promise<User> {
    await this.initialize();
    
    const userIndex = this.users.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    const oldUser = this.users[userIndex];
    
    // Check email uniqueness if email changed
    if (data.email && data.email !== oldUser.email) {
      const emailExists = this.users.find(u => u.id !== id && u.email.toLowerCase() === data.email!.toLowerCase());
      if (emailExists) {
        throw new Error(`Email "${data.email}" is already in use`);
      }
    }
    
    // Update user
    this.users[userIndex] = { ...oldUser, ...data };
    await this.saveUsers();
    
    console.log(`✅ User ${id} updated`);
    return this.users[userIndex];
  }

  /**
   * Delete user
   */
  async deleteUser(id: number): Promise<void> {
    await this.initialize();
    
    const userIndex = this.users.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    const user = this.users[userIndex];
    
    // Update organization user count
    const org = this.organizations.find(o => o.id === user.organization_id);
    if (org && org.users_count) {
      org.users_count--;
      await this.saveOrganizations();
    }
    
    // Delete user
    this.users.splice(userIndex, 1);
    await this.saveUsers();
    
    console.log(`✅ User ${id} deleted`);
  }

  /**
   * Update Organization
   */
  async updateOrganization(id: number, data: Partial<Organization>): Promise<Organization> {
    const orgIndex = this.organizations.findIndex(o => o.id === id);
    if (orgIndex === -1) {
      throw new Error('Organization not found');
    }

    this.organizations[orgIndex] = {
      ...this.organizations[orgIndex],
      ...data,
    };

    await this.saveOrganizations();
    console.log('✅ Organization updated:', this.organizations[orgIndex].name);
    return this.organizations[orgIndex];
  }

  /**
   * Test Backend Connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const isHealthy = await apiService.healthCheck();
      console.log('Backend health check:', isHealthy ? 'Connected' : 'Failed');
      return isHealthy;
    } catch (error) {
      console.error('Backend connection test failed:', error);
      return false;
    }
  }

  /**
   * Reports & Analytics
   */

  async getCostSummary(params: {
    siteId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any> {
    try {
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

  async getSupplierPerformance(params: {
    siteId?: string;
    supplierId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any[]> {
    try {
      const queryParams = new URLSearchParams({
        from: params.startDate.toISOString().split('T')[0],
        to: params.endDate.toISOString().split('T')[0],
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
      console.error('Failed to fetch supplier performance:', error);
      return [];
    }
  }

  async getProductionEfficiency(params: {
    siteId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any> {
    try {
      const queryParams = new URLSearchParams({
        from: params.startDate.toISOString().split('T')[0],
        to: params.endDate.toISOString().split('T')[0],
        ...(params.siteId && { site_id: params.siteId }),
      });
      
      const response = await apiService.request(`/reports/production-efficiency?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch production efficiency:', error);
      return { grossCost: 0, netCost: 0, taxAmount: 0, taxRate: 0, budget: 0, variance: 0 };
    }
  }

  async getProfitMargin(params: {
    siteId?: string;
    recipeId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any[]> {
    try {
      const queryParams = new URLSearchParams({
        from: params.startDate.toISOString().split('T')[0],
        to: params.endDate.toISOString().split('T')[0],
        ...(params.siteId && { site_id: params.siteId }),
        ...(params.recipeId && { recipe_id: params.recipeId }),
      });
      
      const response = await apiService.request(`/reports/profit-margin?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch profit margin:', error);
      return [];
    }
  }

  async getExpenseAnalytics(params: {
    siteId?: string;
    supplierId?: string;
    startDate: Date;
    endDate: Date;
  }): Promise<any> {
    try {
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

  async getExpenseTrends(params: {
    siteId?: string;
    period: 'month' | 'quarter' | 'year';
  }): Promise<any[]> {
    try {
      const queryParams = new URLSearchParams({
        period: params.period,
        ...(params.siteId && { site_id: params.siteId }),
      });
      
      const response = await apiService.request(`/expense-analytics/trends?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch expense trends:', error);
      return [];
    }
  }

  /**
   * Mock data methods removed - see comment block at end of file
   */

  private getMockCostSummary(params: any) {
    const grossCosts = 45000; // Cost without tax
    const avgTaxRate = 9.5; // Average tax rate %
    const taxAmount = grossCosts * (avgTaxRate / 100);
    const netCosts = grossCosts + taxAmount;

    return {
      periodStart: params.startDate,
      periodEnd: params.endDate,
      siteId: params.siteId,
      siteName: params.siteId ? 'Site 1' : 'All Sites',
      totalRevenue: {
        value: 125000,
        grossCost: 125000,
        netCost: 125000,
        taxAmount: 0,
        taxRate: 0,
      },
      totalCosts: {
        grossCost: grossCosts,     // Cost without tax
        netCost: netCosts,          // Cost with tax
        taxAmount: taxAmount,       // Tax amount
        taxRate: avgTaxRate,        // Average tax rate
      },
      profitMargin: {
        gross: ((125000 - grossCosts) / 125000) * 100,  // Without tax
        net: ((125000 - netCosts) / 125000) * 100,      // With tax
      },
      orders: 342,
      averageOrderValue: {
        value: 365.5,
        grossCost: 131.6,
        netCost: 144.1,  // 131.6 + 9.5% tax
        taxAmount: 12.5,
        taxRate: avgTaxRate,
      },
    };
  }

  private getMockSupplierPerformance(params: any) {
    return [
      {
        supplierId: '1',
        supplierName: 'Fresh Foods Co.',
        periodStart: params.startDate,
        periodEnd: params.endDate,
        siteId: params.siteId,
        totalSpend: {
          grossCost: 18500,
          netCost: 20165,  // 18500 + 9% tax
          taxAmount: 1665,
          taxRate: 9.0,
        },
        onTimeDeliveryRate: 95.5,
        priceStabilityScore: 8.7,
        qualityRating: 4.5,
        totalOrders: 45,
        averageOrderValue: {
          value: 411.1,
          grossCost: 411.1,
          netCost: 448.1,  // 411.1 + 9% tax
          taxAmount: 37.0,
          taxRate: 9.0,
        },
      },
      {
        supplierId: '2',
        supplierName: 'Quality Meats Ltd.',
        periodStart: params.startDate,
        periodEnd: params.endDate,
        siteId: params.siteId,
        totalSpend: {
          grossCost: 26500,
          netCost: 29015,  // 26500 + 9.5% tax
          taxAmount: 2515,
          taxRate: 9.5,
        },
        onTimeDeliveryRate: 88.2,
        priceStabilityScore: 7.2,
        qualityRating: 4.2,
        totalOrders: 38,
        averageOrderValue: {
          value: 697.4,
          grossCost: 697.4,
          netCost: 763.7,  // 697.4 + 9.5% tax
          taxAmount: 66.3,
          taxRate: 9.5,
        },
      },
    ];
  }

  private getMockProductionEfficiency(params: any) {
    const grossCost = 28500;
    const taxRate = 9.0;
    const taxAmount = grossCost * (taxRate / 100);

    return {
      periodStart: params.startDate,
      periodEnd: params.endDate,
      siteId: params.siteId,
      siteName: params.siteId ? 'Site 1' : 'All Sites',
      totalBatches: 128,
      averageYieldPercentage: 85.7,
      plannedQuantity: 1850,
      actualQuantity: 1585,
      costs: {
        grossCost: grossCost,
        netCost: grossCost + taxAmount,
        taxAmount: taxAmount,
        taxRate: taxRate,
      },
      efficiency: 85.7,
    };
  }

  private getMockProfitMargin(params: any) {
    return [
      {
        periodStart: params.startDate,
        periodEnd: params.endDate,
        siteId: params.siteId,
        recipeId: '1',
        recipeName: 'Beef Bourguignon',
        salesPrice: 32.50,
        costs: {
          grossCost: 9.20,      // Cost without tax
          netCost: 10.03,       // Cost with tax (9.20 + 9%)
          taxAmount: 0.83,
          taxRate: 9.0,
        },
        profitMargin: {
          gross: ((32.50 - 9.20) / 32.50) * 100,   // 71.7%
          net: ((32.50 - 10.03) / 32.50) * 100,    // 69.1%
        },
        totalSold: 145,
        totalRevenue: 4712.50,
        totalProfit: {
          value: 3378.75,
          grossCost: 3378.75,
          netCost: 3258.40,  // After tax
          taxAmount: 120.35,
          taxRate: 9.0,
        },
      },
      {
        periodStart: params.startDate,
        periodEnd: params.endDate,
        siteId: params.siteId,
        recipeId: '2',
        recipeName: 'Pan-Seared Salmon',
        salesPrice: 28.00,
        costs: {
          grossCost: 11.50,
          netCost: 12.54,    // 11.50 + 9% tax
          taxAmount: 1.04,
          taxRate: 9.0,
        },
        profitMargin: {
          gross: ((28.00 - 11.50) / 28.00) * 100,  // 58.9%
          net: ((28.00 - 12.54) / 28.00) * 100,    // 55.2%
        },
        totalSold: 112,
        totalRevenue: 3136.00,
        totalProfit: {
          value: 1848.00,
          grossCost: 1848.00,
          netCost: 1731.52,  // After tax
          taxAmount: 116.48,
          taxRate: 9.0,
        },
      },
    ];
  }

  private getMockExpenseAnalytics(params: any) {
    const grossTotal = 45000;
    const avgTaxRate = 9.5;
    const taxTotal = grossTotal * (avgTaxRate / 100);
    const netTotal = grossTotal + taxTotal;

    return {
      periodStart: params.startDate,
      periodEnd: params.endDate,
      siteId: params.siteId,
      supplierId: params.supplierId,
      totalSpend: {
        grossCost: grossTotal,
        netCost: netTotal,
        taxAmount: taxTotal,
        taxRate: avgTaxRate,
      },
      budgetAmount: 48000,
      varianceAmount: {
        value: netTotal - 48000,  // Variance based on net costs
        grossCost: grossTotal - 48000,
        netCost: netTotal - 48000,
        taxAmount: taxTotal,
        taxRate: avgTaxRate,
      },
      invoiceCount: 83,
      categories: [
        {
          category: 'Proteins',
          spend: {
            grossCost: 18500,
            netCost: 20165,  // 18500 + 9% tax
            taxAmount: 1665,
            taxRate: 9.0,
          },
          percentage: 41.1,
        },
        {
          category: 'Produce',
          spend: {
            grossCost: 12300,
            netCost: 13407,  // 12300 + 9% tax
            taxAmount: 1107,
            taxRate: 9.0,
          },
          percentage: 27.3,
        },
        {
          category: 'Dairy',
          spend: {
            grossCost: 8200,
            netCost: 8938,   // 8200 + 9% tax
            taxAmount: 738,
            taxRate: 9.0,
          },
          percentage: 18.2,
        },
        {
          category: 'Dry Goods',
          spend: {
            grossCost: 6000,
            netCost: 12720,   // 6000 + 12% tax (higher rate)
            taxAmount: 720,
            taxRate: 12.0,
          },
          percentage: 13.4,
        },
      ],
    };
  }

  private getMockExpenseTrends(params: any) {
    const months = ['2024-07', '2024-08', '2024-09', '2024-10'];
    return months.map((month, index) => {
      const grossCost = 42000 + (index * 1500);
      const taxRate = 9.5;
      const taxAmount = grossCost * (taxRate / 100);
      const netCost = grossCost + taxAmount;

      return {
        period: month,
        costs: {
          grossCost: grossCost,
          netCost: netCost,
          taxAmount: taxAmount,
          taxRate: taxRate,
        },
        budget: 48000,
        variance: netCost - 48000,
      };
    });
  }

  /**
   * Tax Management Methods
   */

  async getTaxRegions(): Promise<any[]> {
    try {
      const response = await apiService.request('/tax-regions');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch tax regions:', error);
      return [];
    }
  }

  async getTaxRates(regionId?: string): Promise<any[]> {
    try {
      const url = regionId ? `/tax-rates?region_id=${regionId}` : '/tax-rates';
      const response = await apiService.request(url);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch tax rates:', error);
      return [];
    }
  }

  async getSites(): Promise<any[]> {
    try {
      const response = await apiService.request('/sites');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch sites:', error);
      return [];
    }
  }

  async updateTaxRate(rate: any): Promise<any> {
    try {
      const response = await apiService.request(`/tax-rates/${rate.id}`, {
        method: 'PUT',
        body: JSON.stringify(rate),
      });
      return response.data;
    } catch (error) {
      console.error('Failed to update tax rate:', error);
      throw error;
    }
  }

  async saveSiteTaxOverride(siteId: string, override: any): Promise<any> {
    try {
      const response = await apiService.request(`/sites/${siteId}/tax-overrides`, {
        method: 'POST',
        body: JSON.stringify(override),
      });
      return response.data;
    } catch (error) {
      console.error('Failed to save site tax override:', error);
      throw error;
    }
  }

  async removeSiteTaxOverride(siteId: string, rateType: string): Promise<void> {
    try {
      await apiService.request(`/sites/${siteId}/tax-overrides/${rateType}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Failed to remove site tax override:', error);
      throw error;
    }
  }

  /**
   * Get tax rates for a specific site (inherited from region + overrides)
   */
  async getSiteTaxRates(siteId: string): Promise<any[]> {
    try {
      const response = await apiService.request(`/sites/${siteId}/tax-rates`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch site tax rates:', error);
      return [];
    }
  }

  /**
   * Get tax rate for a specific product at a specific site
   */
  async getProductTaxRate(productId: string, siteId: string): Promise<number> {
    try {
      const response = await apiService.request(
        `/products/${productId}/tax-rate?site_id=${siteId}`
      );
      return response.data.rate;
    } catch (error) {
      console.error('Failed to fetch product tax rate:', error);
      return 0;
    }
  }

  /**
   * Mock data for tax system
   */

  private getMockTaxRegions() {
    return [
      {
        id: '1',
        country: 'Netherlands',
        countryCode: 'NL',
        name: 'Netherlands',
        displayName: 'Netherlands',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        country: 'United States',
        countryCode: 'US',
        state: 'New York',
        stateCode: 'NY',
        name: 'New York',
        displayName: 'New York, USA',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '3',
        country: 'United States',
        countryCode: 'US',
        state: 'California',
        stateCode: 'CA',
        name: 'California',
        displayName: 'California, USA',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '4',
        country: 'Canada',
        countryCode: 'CA',
        state: 'Ontario',
        stateCode: 'ON',
        name: 'Ontario',
        displayName: 'Ontario, Canada',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }

  private getMockTaxRates() {
    return [
      // Netherlands
      {
        id: '1',
        taxRegionId: '1',
        rateType: 'standard',
        rateName: 'Standard VAT',
        ratePercentage: 21.0,
        description: 'Standard VAT rate for most goods and services',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        taxRegionId: '1',
        rateType: 'reduced',
        rateName: 'Reduced VAT',
        ratePercentage: 9.0,
        description: 'Reduced rate for food, books, medicine',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '3',
        taxRegionId: '1',
        rateType: 'zero',
        rateName: 'Zero VAT',
        ratePercentage: 0.0,
        description: 'Zero-rated but VAT registered',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '4',
        taxRegionId: '1',
        rateType: 'none',
        rateName: 'No VAT',
        ratePercentage: 0.0,
        description: 'VAT exempt or not applicable',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // New York
      {
        id: '5',
        taxRegionId: '2',
        rateType: 'standard',
        rateName: 'NY Combined Sales Tax',
        ratePercentage: 8.875,
        description: 'NY State (4%) + NYC (4.875%)',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '6',
        taxRegionId: '2',
        rateType: 'reduced',
        rateName: 'NY Food Tax',
        ratePercentage: 0.0,
        description: 'Most food items are exempt',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '7',
        taxRegionId: '2',
        rateType: 'zero',
        rateName: 'Zero Tax',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '8',
        taxRegionId: '2',
        rateType: 'none',
        rateName: 'No Tax',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // California
      {
        id: '9',
        taxRegionId: '3',
        rateType: 'standard',
        rateName: 'CA Sales Tax',
        ratePercentage: 7.25,
        description: 'California base sales tax (varies by locality)',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '10',
        taxRegionId: '3',
        rateType: 'reduced',
        rateName: 'CA Food Tax',
        ratePercentage: 0.0,
        description: 'Unprepared food is exempt',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '11',
        taxRegionId: '3',
        rateType: 'zero',
        rateName: 'Zero Tax',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '12',
        taxRegionId: '3',
        rateType: 'none',
        rateName: 'No Tax',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      // Ontario, Canada
      {
        id: '13',
        taxRegionId: '4',
        rateType: 'standard',
        rateName: 'HST',
        ratePercentage: 13.0,
        description: 'Harmonized Sales Tax (Federal GST 5% + Provincial PST 8%)',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '14',
        taxRegionId: '4',
        rateType: 'reduced',
        rateName: 'Basic Groceries',
        ratePercentage: 0.0,
        description: 'Most basic groceries are zero-rated',
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '15',
        taxRegionId: '4',
        rateType: 'zero',
        rateName: 'Zero-rated',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '16',
        taxRegionId: '4',
        rateType: 'none',
        rateName: 'Exempt',
        ratePercentage: 0.0,
        effectiveFrom: new Date('2020-01-01'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }

  private getMockSites() {
    return [
      {
        id: '1',
        name: 'Downtown Restaurant',
        organizationId: '1',
        address: '123 Main St, Amsterdam',
        phone: '+31-20-123-4567',
        email: 'downtown@restaurant.com',
        timezone: 'Europe/Amsterdam',
        currency: 'EUR',
        taxRegionId: '1',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        name: 'Manhattan Location',
        organizationId: '1',
        address: '456 5th Ave, New York, NY',
        phone: '+1-212-555-0100',
        email: 'manhattan@restaurant.com',
        timezone: 'America/New_York',
        currency: 'USD',
        taxRegionId: '2',
        customTaxRates: [
          {
            id: 'override-1',
            siteId: '2',
            rateType: 'standard',
            rateName: 'Custom NY Rate',
            ratePercentage: 8.5,
            description: 'Custom rate for this location',
            effectiveFrom: new Date('2024-01-01'),
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }
}

const backendService = new BackendService();
export default backendService;
