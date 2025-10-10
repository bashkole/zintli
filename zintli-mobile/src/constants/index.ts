// Constants for Zintli Mobile App

export const APP_CONFIG = {
  name: 'Zintli',
  version: '1.0.0',
  description: 'Professional Recipe & Menu Engineering System',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.zintli.app',
  environment: process.env.NODE_ENV || 'development',
} as const;

export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    PROFILE: '/auth/profile',
  },
  
  // Recipes
  RECIPES: {
    LIST: '/recipes',
    CREATE: '/recipes',
    GET: (id: string) => `/recipes/${id}`,
    UPDATE: (id: string) => `/recipes/${id}`,
    DELETE: (id: string) => `/recipes/${id}`,
    VERSIONS: (id: string) => `/recipes/${id}/versions`,
    APPROVE: (id: string) => `/recipes/${id}/approve`,
    REVERT: (id: string) => `/recipes/${id}/revert`,
  },
  
  // Ingredients
  INGREDIENTS: {
    LIST: '/ingredients',
    CREATE: '/ingredients',
    GET: (id: string) => `/ingredients/${id}`,
    UPDATE: (id: string) => `/ingredients/${id}`,
    DELETE: (id: string) => `/ingredients/${id}`,
    SEARCH: '/ingredients/search',
    SCAN: '/ingredients/scan',
  },
  
  // Shopping Lists
  SHOPPING: {
    LIST: '/shopping-lists',
    CREATE: '/shopping-lists',
    GET: (id: string) => `/shopping-lists/${id}`,
    UPDATE: (id: string) => `/shopping-lists/${id}`,
    DELETE: (id: string) => `/shopping-lists/${id}`,
    ITEMS: (id: string) => `/shopping-lists/${id}/items`,
    ADD_ITEM: (id: string) => `/shopping-lists/${id}/items`,
    UPDATE_ITEM: (id: string, itemId: string) => `/shopping-lists/${id}/items/${itemId}`,
    DELETE_ITEM: (id: string, itemId: string) => `/shopping-lists/${id}/items/${itemId}`,
  },
  
  // Production
  PRODUCTION: {
    MEP: '/production/mep',
    BATCHES: '/production/batches',
    CREATE_BATCH: '/production/batches',
    UPDATE_BATCH: (id: string) => `/production/batches/${id}`,
    ANALYTICS: (id: string) => `/production/batches/${id}/analytics`,
  },
  
  // Invoices & Expenses
  INVOICES: {
    LIST: '/invoices',
    CREATE: '/invoices',
    GET: (id: string) => `/invoices/${id}`,
    UPDATE: (id: string) => `/invoices/${id}`,
    DELETE: (id: string) => `/invoices/${id}`,
    APPROVE: (id: string) => `/invoices/${id}/approve`,
    LINE_ITEMS: (id: string) => `/invoices/${id}/line-items`,
    MATCH_SHOPPING: (id: string) => `/invoices/${id}/match-shopping-list`,
    RESOLVE_DISCREPANCIES: (id: string) => `/invoices/${id}/resolve-discrepancies`,
  },
  
  // Expense Analytics
  EXPENSES: {
    ANALYTICS: '/expense-analytics',
    SUPPLIERS: '/expense-analytics/suppliers',
    TRENDS: '/expense-analytics/trends',
    BUDGET_VARIANCE: '/expense-analytics/budget-variance',
    RECORDS: '/expense-records',
    CREATE_RECORD: '/expense-records',
  },
  
  // Reports
  REPORTS: {
    COST_SUMMARY: '/reports/cost-summary',
    SUPPLIER_PERFORMANCE: '/reports/supplier-performance',
    PRODUCTION_EFFICIENCY: '/reports/production-efficiency',
    PROFIT_MARGIN: '/reports/profit-margin',
  },
} as const;

export const USER_ROLES = {
  F_B_DIRECTOR: 'F&B Director',
  HEAD_CHEF: 'Head Chef',
  SOUS_CHEF: 'Sous Chef',
  CHEF_RD: 'Chef R&D',
  CDP_COOK: 'CDP/Cook',
} as const;

export const RECIPE_STATUS = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  ARCHIVED: 'Archived',
} as const;

export const INVOICE_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  PAID: 'PAID',
  DISPUTED: 'DISPUTED',
} as const;

export const SHOPPING_LIST_STATUS = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
} as const;

export const NUTRITION_UNITS = {
  CALORIES: 'kcal',
  PROTEIN: 'g',
  CARBS: 'g',
  FAT: 'g',
  FIBER: 'g',
  SUGAR: 'g',
  SODIUM: 'mg',
  CHOLESTEROL: 'mg',
  SATURATED_FAT: 'g',
  TRANS_FAT: 'g',
} as const;

export const STORAGE_TYPES = {
  ROOM: 'Room',
  REFRIGERATED: 'Refrigerated',
  FROZEN: 'Frozen',
} as const;

export const DIFFICULTY_LEVELS = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
} as const;

export const CATEGORIES = {
  APPETIZER: 'Appetizer',
  SOUP: 'Soup',
  SALAD: 'Salad',
  MAIN_COURSE: 'Main Course',
  DESSERT: 'Dessert',
  BEVERAGE: 'Beverage',
  SIDE_DISH: 'Side Dish',
  SAUCE: 'Sauce',
  BREAD: 'Bread',
  PASTA: 'Pasta',
  RICE: 'Rice',
  SEAFOOD: 'Seafood',
  MEAT: 'Meat',
  VEGETARIAN: 'Vegetarian',
  VEGAN: 'Vegan',
} as const;

export const CUISINES = {
  AMERICAN: 'American',
  ITALIAN: 'Italian',
  FRENCH: 'French',
  CHINESE: 'Chinese',
  JAPANESE: 'Japanese',
  THAI: 'Thai',
  INDIAN: 'Indian',
  MEXICAN: 'Mexican',
  MEDITERRANEAN: 'Mediterranean',
  ASIAN: 'Asian',
  EUROPEAN: 'European',
  FUSION: 'Fusion',
} as const;

export const ALLERGENS = {
  GLUTEN: 'Gluten',
  DAIRY: 'Dairy',
  EGGS: 'Eggs',
  NUTS: 'Nuts',
  PEANUTS: 'Peanuts',
  SOY: 'Soy',
  FISH: 'Fish',
  SHELLFISH: 'Shellfish',
  SESAME: 'Sesame',
  MUSTARD: 'Mustard',
  CELERY: 'Celery',
  LUPIN: 'Lupin',
  SULPHITES: 'Sulphites',
} as const;

export const UNITS = {
  // Weight
  GRAM: 'g',
  KILOGRAM: 'kg',
  OUNCE: 'oz',
  POUND: 'lb',
  
  // Volume
  MILLILITER: 'ml',
  LITER: 'l',
  TEASPOON: 'tsp',
  TABLESPOON: 'tbsp',
  CUP: 'cup',
  PINT: 'pt',
  QUART: 'qt',
  GALLON: 'gal',
  
  // Count
  PIECE: 'pc',
  DOZEN: 'dozen',
  BUNCH: 'bunch',
  HEAD: 'head',
  CLOVE: 'clove',
  
  // Length
  CENTIMETER: 'cm',
  METER: 'm',
  INCH: 'in',
  FOOT: 'ft',
} as const;

export const CURRENCIES = {
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
  CAD: 'CAD',
  AUD: 'AUD',
  JPY: 'JPY',
  CNY: 'CNY',
  INR: 'INR',
  BRL: 'BRL',
  MXN: 'MXN',
} as const;

export const TIMEZONES = {
  UTC: 'UTC',
  EST: 'America/New_York',
  PST: 'America/Los_Angeles',
  GMT: 'Europe/London',
  CET: 'Europe/Paris',
  JST: 'Asia/Tokyo',
  CST: 'Asia/Shanghai',
  IST: 'Asia/Kolkata',
  AEST: 'Australia/Sydney',
} as const;

export const NOTIFICATION_TYPES = {
  COST_ALERT: 'cost_alert',
  APPROVAL_REQUEST: 'approval_request',
  PRODUCTION_UPDATE: 'production_update',
  SUPPLIER_UPDATE: 'supplier_update',
  SYSTEM_UPDATE: 'system_update',
} as const;

export const DASHBOARD_WIDGETS = {
  COST_SUMMARY: 'cost-summary',
  PRODUCTION_STATUS: 'production-status',
  SUPPLIER_PERFORMANCE: 'supplier-performance',
  RECENT_ACTIVITY: 'recent-activity',
  BUDGET_TRACKING: 'budget-tracking',
  INVOICE_STATUS: 'invoice-status',
} as const;

export const MOBILE_FEATURES = {
  VOICE_INPUT: 'voice_input',
  BARCODE_SCANNER: 'barcode_scanner',
  OFFLINE_SYNC: 'offline_sync',
  PUSH_NOTIFICATIONS: 'push_notifications',
  CAMERA_CAPTURE: 'camera_capture',
  GESTURE_NAVIGATION: 'gesture_navigation',
} as const;

export const API_LIMITS = {
  MAX_RECIPES_PER_PAGE: 50,
  MAX_INGREDIENTS_PER_PAGE: 100,
  MAX_SHOPPING_ITEMS_PER_PAGE: 200,
  MAX_INVOICES_PER_PAGE: 100,
  MAX_BATCHES_PER_PAGE: 50,
  MAX_SEARCH_RESULTS: 100,
} as const;

export const CACHE_DURATION = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 2 * 60 * 60 * 1000, // 2 hours
  VERY_LONG: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export const OFFLINE_STORAGE = {
  MAX_RECIPES: 1000,
  MAX_INGREDIENTS: 5000,
  MAX_SHOPPING_LISTS: 100,
  MAX_INVOICES: 500,
  MAX_BATCHES: 1000,
} as const;
