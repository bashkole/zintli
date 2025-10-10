// Core Types for Zintli Mobile App

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  sites: Site[];
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 
  | 'F&B Director'
  | 'Head Chef'
  | 'Sous Chef'
  | 'Chef R&D'
  | 'CDP/Cook';

export interface Site {
  id: string;
  name: string;
  organizationId: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  currency: string;
  taxRegionId?: string;
  customTaxRates?: TaxRateOverride[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Organization {
  id: string;
  name: string;
  type: 'Restaurant' | 'Hotel' | 'Catering' | 'Multi-site';
  country: string;
  defaultTaxRegionId?: string;
  sites: Site[];
  settings: OrganizationSettings;
  createdAt: Date;
  updatedAt: Date;
}

// Tax System Types
export type TaxRateType = 'standard' | 'reduced' | 'zero' | 'none';

export interface TaxRegion {
  id: string;
  country: string;
  countryCode: string; // ISO 3166-1 alpha-2
  state?: string;
  stateCode?: string; // US: CA, NY / Canada: ON, QC
  name: string;
  displayName: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaxRate {
  id: string;
  taxRegionId: string;
  rateType: TaxRateType;
  rateName: string;
  ratePercentage: number;
  description?: string;
  effectiveFrom: Date;
  effectiveTo?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaxRateOverride {
  id: string;
  siteId: string;
  rateType: TaxRateType;
  rateName: string;
  ratePercentage: number;
  description?: string;
  effectiveFrom: Date;
  effectiveTo?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaxConfiguration {
  region: TaxRegion;
  rates: TaxRate[];
  siteOverrides?: TaxRateOverride[];
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  notifications: NotificationSettings;
  dashboard: DashboardSettings;
}

export interface NotificationSettings {
  costAlerts: boolean;
  approvalRequests: boolean;
  productionUpdates: boolean;
  supplierUpdates: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
}

export interface DashboardSettings {
  defaultSite: string;
  widgets: DashboardWidget[];
  layout: 'grid' | 'list';
}

export interface DashboardWidget {
  id: string;
  type: 'cost-summary' | 'production-status' | 'supplier-performance' | 'recent-activity';
  position: number;
  size: 'small' | 'medium' | 'large';
  config: Record<string, any>;
}

// Recipe Types
export interface Recipe {
  id: string;
  name: string;
  description: string;
  category: string;
  cuisine: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prepTime: number; // minutes
  cookTime: number; // minutes
  servings: number;
  yield: number;
  unit: string;
  cost: number;
  salePrice: number;
  grossProfit: number;
  grossProfitMargin: number;
  status: 'Draft' | 'Active' | 'Archived';
  version: number;
  organizationId: string;
  siteId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecipeVersion {
  id: string;
  recipeId: string;
  version: number;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  instructions: RecipeInstruction[];
  nutrition: NutritionInfo;
  cost: number;
  salePrice: number;
  grossProfit: number;
  grossProfitMargin: number;
  status: 'Draft' | 'Active' | 'Archived';
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecipeIngredient {
  id: string;
  ingredientId: string;
  ingredient: Ingredient;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  notes?: string;
  isOptional: boolean;
  substitutions: IngredientSubstitution[];
}

export interface RecipeInstruction {
  id: string;
  step: number;
  instruction: string;
  time: number; // minutes
  temperature?: number;
  notes?: string;
}

export interface IngredientSubstitution {
  id: string;
  ingredientId: string;
  ingredient: Ingredient;
  ratio: number;
  notes?: string;
}

// Ingredient Types
export interface Ingredient {
  id: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  unit: string;
  cost: number;
  supplier: Supplier;
  nutrition: NutritionInfo;
  allergens: string[];
  storage: StorageInfo;
  shelfLife: number; // days
  isActive: boolean;
  organizationId: string;
  siteId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  cholesterol: number;
  saturatedFat: number;
  transFat: number;
  unit: string; // per 100g, per serving, etc.
}

export interface StorageInfo {
  temperature: 'Room' | 'Refrigerated' | 'Frozen';
  humidity: 'Low' | 'Medium' | 'High';
  light: 'Dark' | 'Indirect' | 'Direct';
  notes?: string;
}

// Supplier Types
export interface Supplier {
  id: string;
  name: string;
  contact: ContactInfo;
  address: Address;
  paymentTerms: string;
  deliveryTerms: string;
  minimumOrder: number;
  currency: string;
  isActive: boolean;
  performance: SupplierPerformance;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContactInfo {
  primary: string;
  secondary?: string;
  email: string;
  website?: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface SupplierPerformance {
  onTimeDelivery: number; // percentage
  priceStability: number; // score 1-10
  qualityRating: number; // score 1-10
  totalOrders: number;
  totalValue: number;
  lastOrderDate: Date;
}

// Shopping List Types
export interface ShoppingList {
  id: string;
  siteId: string;
  name: string;
  status: 'Draft' | 'Active' | 'Completed' | 'Archived';
  totalCost: number;
  itemCount: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  items: ShoppingListItem[];
}

export interface ShoppingListItem {
  id: string;
  shoppingListId: string;
  ingredientId: string;
  ingredient: Ingredient;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  supplier: Supplier;
  notes?: string;
  isPurchased: boolean;
  purchasedAt?: Date;
  purchasedBy?: string;
}

// Invoice & Expense Types
export interface Invoice {
  id: string;
  supplierId: string;
  siteId: string;
  invoiceNumber: string;
  invoiceDate: Date;
  totalAmount: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'DISPUTED';
  submittedBy: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  lineItems: InvoiceLineItem[];
}

export interface InvoiceLineItem {
  id: string;
  invoiceId: string;
  ingredientId: string;
  ingredient: Ingredient;
  shoppingListItemId?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  notes?: string;
}

export interface ExpenseRecord {
  id: string;
  organizationId: string;
  siteId?: string;
  supplierId?: string;
  periodStart: Date;
  periodEnd: Date;
  totalSpend: number;
  budgetAmount?: number;
  varianceAmount?: number;
  invoiceCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// Production Types
export interface ProductionBatch {
  id: string;
  recipeVersionId: string;
  recipeVersion: RecipeVersion;
  siteId: string;
  plannedQuantity: number;
  actualQuantity?: number;
  actualYieldPercentage?: number;
  productionDate: Date;
  notes?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message: string;
  success: boolean;
  timestamp: string;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RecipeForm {
  name: string;
  description: string;
  category: string;
  cuisine: string;
  difficulty: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  yield: number;
  unit: string;
  salePrice: number;
  ingredients: RecipeIngredientForm[];
  instructions: RecipeInstructionForm[];
}

export interface RecipeIngredientForm {
  ingredientId: string;
  quantity: number;
  unit: string;
  notes?: string;
  isOptional: boolean;
}

export interface RecipeInstructionForm {
  step: number;
  instruction: string;
  time: number;
  temperature?: number;
  notes?: string;
}

// Navigation Types
export type RootStackParamList = {
  '(auth)': undefined;
  '(tabs)': undefined;
};

export type AuthStackParamList = {
  login: undefined;
  'site-selection': undefined;
};

export type TabParamList = {
  index: undefined;
  recipes: undefined;
  ingredients: undefined;
  shopping: undefined;
  production: undefined;
  reports: undefined;
};

// Store Types
export interface AuthState {
  user: User | null;
  currentSite: Site | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface RecipeState {
  recipes: Recipe[];
  currentRecipe: Recipe | null;
  isLoading: boolean;
  error: string | null;
}

export interface IngredientState {
  ingredients: Ingredient[];
  currentIngredient: Ingredient | null;
  isLoading: boolean;
  error: string | null;
}

export interface ShoppingListState {
  shoppingLists: ShoppingList[];
  currentShoppingList: ShoppingList | null;
  isLoading: boolean;
  error: string | null;
}

// Report Types
export type CostViewMode = 'gross' | 'net'; // Gross = AP (As Purchased), Net = EP (Edible Portion)

export interface CostBreakdown {
  grossCost: number;  // AP Cost - As purchased from supplier
  netCost: number;    // EP Cost - After yield losses (trim/cook)
  yieldLoss: number;  // Total loss percentage
  trimLoss: number;   // Trim/preparation loss %
  cookLoss: number;   // Cooking loss %
}

export interface CostSummaryReport {
  periodStart: Date;
  periodEnd: Date;
  siteId?: string;
  siteName?: string;
  totalRevenue: CostBreakdown & { value: number };
  totalCosts: CostBreakdown;
  profitMargin: {
    gross: number;  // Based on AP costs
    net: number;    // Based on EP costs
  };
  orders: number;
  averageOrderValue: CostBreakdown & { value: number };
}

export interface SupplierPerformanceReport {
  supplierId: string;
  supplierName: string;
  periodStart: Date;
  periodEnd: Date;
  siteId?: string;
  totalSpend: CostBreakdown;
  onTimeDeliveryRate: number;
  priceStabilityScore: number;
  qualityRating: number;
  totalOrders: number;
  averageOrderValue: CostBreakdown & { value: number };
}

export interface ProductionEfficiencyReport {
  periodStart: Date;
  periodEnd: Date;
  siteId?: string;
  siteName?: string;
  totalBatches: number;
  averageYieldPercentage: number;
  plannedQuantity: number;
  actualQuantity: number;
  costs: CostBreakdown;
  efficiency: number; // Actual vs planned %
}

export interface ProfitMarginReport {
  periodStart: Date;
  periodEnd: Date;
  siteId?: string;
  recipeId?: string;
  recipeName?: string;
  salesPrice: number;
  costs: CostBreakdown;
  profitMargin: {
    gross: number;  // (Price - AP Cost) / Price
    net: number;    // (Price - EP Cost) / Price
  };
  totalSold: number;
  totalRevenue: number;
  totalProfit: CostBreakdown & { value: number };
}

export interface ExpenseAnalytics {
  periodStart: Date;
  periodEnd: Date;
  siteId?: string;
  supplierId?: string;
  totalSpend: CostBreakdown;
  budgetAmount?: number;
  varianceAmount: CostBreakdown & { value: number };
  invoiceCount: number;
  categories: Array<{
    category: string;
    spend: CostBreakdown;
    percentage: number;
  }>;
}

export interface ExpenseTrend {
  period: string; // e.g., "2024-01", "2024-Q1"
  costs: CostBreakdown;
  budget?: number;
  variance: number;
}

export interface ReportFilters {
  siteId?: string;
  supplierId?: string;
  startDate: Date;
  endDate: Date;
  viewMode: CostViewMode;
}

export interface ReportState {
  costSummary: CostSummaryReport | null;
  supplierPerformance: SupplierPerformanceReport[];
  productionEfficiency: ProductionEfficiencyReport | null;
  profitMargin: ProfitMarginReport[];
  expenseAnalytics: ExpenseAnalytics | null;
  expenseTrends: ExpenseTrend[];
  filters: ReportFilters;
  isLoading: boolean;
  error: string | null;
}
