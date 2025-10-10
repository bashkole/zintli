/**
 * Backend API Integration
 * Handles organization and user management with persistent storage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './api';
import { API_ENDPOINTS } from '../config/api';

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
        // Initialize with default org
        this.organizations = [
          {
            id: 1,
            name: 'Guekos House',
            type: 'Restaurant',
            created_at: new Date().toISOString(),
            sites_count: 1,
            users_count: 1,
            recipes_count: 0,
            vat_high: 21,
            vat_low: 9,
          }
        ];
        await this.saveOrganizations();
      }

      // Load users
      const usersData = await AsyncStorage.getItem(BackendService.STORAGE_KEYS.USERS);
      if (usersData) {
        this.users = JSON.parse(usersData);
      } else {
        // Initialize with admin user
        this.users = [
          {
            id: 1,
            name: 'Admin User',
            email: 'admin@zintli.app',
            role: 'admin',
            organization_id: 1,
            password_changed: true,
            created_at: new Date().toISOString(),
          }
        ];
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
    // await apiService.djangoRequest('/api/send-email/', {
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
    await this.initialize();
    
    const newIngredient: Ingredient = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString(),
    };
    
    this.ingredients.push(newIngredient);
    await this.saveIngredients();
    
    console.log('✅ Ingredient created and saved:', newIngredient);
    return newIngredient;
  }

  /**
   * Get all ingredients
   */
  async getIngredients(): Promise<Ingredient[]> {
    await this.initialize();
    return this.ingredients;
  }

  /**
   * Create Recipe
   */
  async createRecipe(data: Omit<Recipe, 'id' | 'created_at'>): Promise<Recipe> {
    await this.initialize();
    
    const newRecipe: Recipe = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString(),
    };
    
    this.recipes.push(newRecipe);
    await this.saveRecipes();
    
    console.log('✅ Recipe created and saved:', newRecipe);
    return newRecipe;
  }

  /**
   * Get all recipes
   */
  async getRecipes(): Promise<Recipe[]> {
    await this.initialize();
    return this.recipes;
  }

  /**
   * Get recipe by ID
   */
  async getRecipe(id: number): Promise<Recipe | null> {
    await this.initialize();
    return this.recipes.find(r => r.id === id) || null;
  }

  /**
   * Update recipe
   */
  async updateRecipe(id: number, data: Partial<Recipe>): Promise<Recipe> {
    await this.initialize();
    
    const recipeIndex = this.recipes.findIndex(r => r.id === id);
    if (recipeIndex === -1) {
      throw new Error('Recipe not found');
    }
    
    this.recipes[recipeIndex] = { ...this.recipes[recipeIndex], ...data };
    await this.saveRecipes();
    
    console.log(`✅ Recipe ${id} updated`);
    return this.recipes[recipeIndex];
  }

  /**
   * Delete recipe
   */
  async deleteRecipe(id: number): Promise<void> {
    await this.initialize();
    
    const recipeIndex = this.recipes.findIndex(r => r.id === id);
    if (recipeIndex === -1) {
      throw new Error('Recipe not found');
    }
    
    this.recipes.splice(recipeIndex, 1);
    await this.saveRecipes();
    
    console.log(`✅ Recipe ${id} deleted`);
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
      
      const response = await apiService.request(`/reports/cost-summary?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch cost summary:', error);
      // Return mock data for development
      return this.getMockCostSummary(params);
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
      
      const response = await apiService.request(`/reports/supplier-performance?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch supplier performance:', error);
      return this.getMockSupplierPerformance(params);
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
      return this.getMockProductionEfficiency(params);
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
      return this.getMockProfitMargin(params);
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
      
      const response = await apiService.request(`/expense-analytics?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch expense analytics:', error);
      return this.getMockExpenseAnalytics(params);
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
      return this.getMockExpenseTrends(params);
    }
  }

  /**
   * Mock data generators for development
   */

  private getMockCostSummary(params: any) {
    return {
      periodStart: params.startDate,
      periodEnd: params.endDate,
      siteId: params.siteId,
      siteName: params.siteId ? 'Site 1' : 'All Sites',
      totalRevenue: {
        value: 125000,
        grossCost: 125000,
        netCost: 125000,
        yieldLoss: 0,
        trimLoss: 0,
        cookLoss: 0,
      },
      totalCosts: {
        grossCost: 45000, // AP Cost
        netCost: 52500,   // EP Cost (higher due to yield losses)
        yieldLoss: 14.3,  // 14.3% total loss
        trimLoss: 8.0,    // 8% trim loss
        cookLoss: 6.3,    // 6.3% cook loss
      },
      profitMargin: {
        gross: 64.0,  // (125000 - 45000) / 125000
        net: 58.0,    // (125000 - 52500) / 125000
      },
      orders: 342,
      averageOrderValue: {
        value: 365.5,
        grossCost: 131.6,
        netCost: 153.5,
        yieldLoss: 14.3,
        trimLoss: 8.0,
        cookLoss: 6.3,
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
          netCost: 21550,
          yieldLoss: 14.2,
          trimLoss: 8.5,
          cookLoss: 5.7,
        },
        onTimeDeliveryRate: 95.5,
        priceStabilityScore: 8.7,
        qualityRating: 4.5,
        totalOrders: 45,
        averageOrderValue: {
          value: 411.1,
          grossCost: 411.1,
          netCost: 478.9,
          yieldLoss: 14.2,
          trimLoss: 8.5,
          cookLoss: 5.7,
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
          netCost: 31000,
          yieldLoss: 14.5,
          trimLoss: 9.0,
          cookLoss: 5.5,
        },
        onTimeDeliveryRate: 88.2,
        priceStabilityScore: 7.2,
        qualityRating: 4.2,
        totalOrders: 38,
        averageOrderValue: {
          value: 697.4,
          grossCost: 697.4,
          netCost: 815.8,
          yieldLoss: 14.5,
          trimLoss: 9.0,
          cookLoss: 5.5,
        },
      },
    ];
  }

  private getMockProductionEfficiency(params: any) {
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
        grossCost: 28500,
        netCost: 33250,
        yieldLoss: 14.3,
        trimLoss: 8.0,
        cookLoss: 6.3,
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
          grossCost: 9.20,  // AP Cost
          netCost: 10.75,   // EP Cost
          yieldLoss: 14.4,
          trimLoss: 9.0,
          cookLoss: 5.4,
        },
        profitMargin: {
          gross: 71.7, // (32.50 - 9.20) / 32.50
          net: 66.9,   // (32.50 - 10.75) / 32.50
        },
        totalSold: 145,
        totalRevenue: 4712.50,
        totalProfit: {
          value: 3378.75,
          grossCost: 3378.75,
          netCost: 3153.75,
          yieldLoss: 14.4,
          trimLoss: 9.0,
          cookLoss: 5.4,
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
          netCost: 13.25,
          yieldLoss: 13.2,
          trimLoss: 8.0,
          cookLoss: 5.2,
        },
        profitMargin: {
          gross: 58.9,
          net: 52.7,
        },
        totalSold: 112,
        totalRevenue: 3136.00,
        totalProfit: {
          value: 1848.00,
          grossCost: 1848.00,
          netCost: 1652.00,
          yieldLoss: 13.2,
          trimLoss: 8.0,
          cookLoss: 5.2,
        },
      },
    ];
  }

  private getMockExpenseAnalytics(params: any) {
    return {
      periodStart: params.startDate,
      periodEnd: params.endDate,
      siteId: params.siteId,
      supplierId: params.supplierId,
      totalSpend: {
        grossCost: 45000,
        netCost: 52500,
        yieldLoss: 14.3,
        trimLoss: 8.0,
        cookLoss: 6.3,
      },
      budgetAmount: 48000,
      varianceAmount: {
        value: 4500,  // Over budget (net cost vs budget)
        grossCost: -3000,  // Under budget on gross
        netCost: 4500,     // Over budget on net
        yieldLoss: 14.3,
        trimLoss: 8.0,
        cookLoss: 6.3,
      },
      invoiceCount: 83,
      categories: [
        {
          category: 'Proteins',
          spend: {
            grossCost: 18500,
            netCost: 21550,
            yieldLoss: 14.2,
            trimLoss: 8.5,
            cookLoss: 5.7,
          },
          percentage: 41.1,
        },
        {
          category: 'Produce',
          spend: {
            grossCost: 12300,
            netCost: 14000,
            yieldLoss: 12.1,
            trimLoss: 9.0,
            cookLoss: 3.1,
          },
          percentage: 27.3,
        },
        {
          category: 'Dairy',
          spend: {
            grossCost: 8200,
            netCost: 9500,
            yieldLoss: 13.7,
            trimLoss: 5.5,
            cookLoss: 8.2,
          },
          percentage: 18.2,
        },
        {
          category: 'Dry Goods',
          spend: {
            grossCost: 6000,
            netCost: 7450,
            yieldLoss: 19.5,
            trimLoss: 12.0,
            cookLoss: 7.5,
          },
          percentage: 13.4,
        },
      ],
    };
  }

  private getMockExpenseTrends(params: any) {
    const months = ['2024-07', '2024-08', '2024-09', '2024-10'];
    return months.map((month, index) => ({
      period: month,
      costs: {
        grossCost: 42000 + (index * 1500),
        netCost: 49000 + (index * 1750),
        yieldLoss: 14.3 + (index * 0.2),
        trimLoss: 8.0,
        cookLoss: 6.3 + (index * 0.2),
      },
      budget: 48000,
      variance: (49000 + (index * 1750)) - 48000,
    }));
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
      return this.getMockTaxRegions();
    }
  }

  async getTaxRates(regionId?: string): Promise<any[]> {
    try {
      const url = regionId ? `/tax-rates?region_id=${regionId}` : '/tax-rates';
      const response = await apiService.request(url);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch tax rates:', error);
      return this.getMockTaxRates();
    }
  }

  async getSites(): Promise<any[]> {
    try {
      const response = await apiService.request('/sites');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch sites:', error);
      return this.getMockSites();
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

export const backendService = new BackendService();
export default backendService;

