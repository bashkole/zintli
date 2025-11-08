/**
 * API Configuration
 * Central configuration for all API endpoints and settings
 */

// Get environment variables with fallbacks
const getEnvVar = (key: string, defaultValue: string): string => {
  // @ts-ignore - Expo env vars
  return process.env[key] || defaultValue;
};

// Hardcoded defaults until Expo env loading is stabilized
const LEGACY_API_BASE_URL_DEFAULT = 'http://217.154.113.94:18080';
const MODERN_API_BASE_URL_DEFAULT = 'http://localhost:3000';

const legacyBaseUrl = getEnvVar('LEGACY_API_BASE_URL', LEGACY_API_BASE_URL_DEFAULT);
const modernBaseUrl = getEnvVar('MODERN_API_BASE_URL', MODERN_API_BASE_URL_DEFAULT);

export const API_CONFIG = {
  // Base URLs
  LEGACY_BASE_URL: legacyBaseUrl,
  MODERN_BASE_URL: modernBaseUrl,
  // Backwards compatibility
  DJANGO_BASE_URL: getEnvVar('API_BASE_URL', legacyBaseUrl),
  FASTAPI_BASE_URL: getEnvVar('FASTAPI_BASE_URL', modernBaseUrl),
  
  // Timeouts
  REQUEST_TIMEOUT: 30000, // 30 seconds
  UPLOAD_TIMEOUT: 120000, // 2 minutes
  
  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
  
  // Cache configuration
  CACHE_EXPIRY: 5 * 60 * 1000, // 5 minutes
  OFFLINE_DATA_MAX_AGE: 96 * 60 * 60 * 1000, // 4 days
  
  // Feature flags
  ENABLE_AI_SCRAPING: getEnvVar('ENABLE_AI_SCRAPING', 'false') === 'true',
  ENABLE_OFFLINE_MODE: getEnvVar('ENABLE_OFFLINE_MODE', 'true') === 'true',
  ENABLE_ANALYTICS: getEnvVar('ENABLE_ANALYTICS', 'false') === 'true',
};

// API Endpoints
export const API_ENDPOINTS = {
  // Django Backend (existing)
  DJANGO: {
    BASE: API_CONFIG.DJANGO_BASE_URL,
    AUTH: {
      LOGIN: '/api/auth/login/',  // Updated to use Phase 1 mobile auth endpoint
      LOGOUT: '/api/auth/logout/',
      REFRESH: '/api/auth/refresh/',
      PROFILE: '/api/auth/profile/',
    },
    RECIPES: {
      LIST: '/api/recipe/',
      DETAIL: (id: number) => `/api/recipe/${id}/`,
      CREATE: '/api/recipe/',
      UPDATE: (id: number) => `/api/recipe/${id}/`,
      DELETE: (id: number) => `/api/recipe/${id}/`,
      SEARCH: '/api/recipe/search/',
    },
    FOOD: {
      LIST: '/api/food/',
      DETAIL: (id: number) => `/api/food/${id}/`,
      CREATE: '/api/food/',
      UPDATE: (id: number) => `/api/food/${id}/`,
      DELETE: (id: number) => `/api/food/${id}/`,
      SEARCH: '/api/food/search/',
    },
    UNITS: {
      LIST: '/api/unit/',
      DETAIL: (id: number) => `/api/unit/${id}/`,
      CREATE: '/api/unit/',
      UPDATE: (id: number) => `/api/unit/${id}/`,
      DELETE: (id: number) => `/api/unit/${id}/`,
    },
    SUPPLIER_ACCOUNTS: {
      LIST: '/api/supplier-account/',
      DETAIL: (id: number) => `/api/supplier-account/${id}/`,
      CREATE: '/api/supplier-account/',
      UPDATE: (id: number) => `/api/supplier-account/${id}/`,
      DELETE: (id: number) => `/api/supplier-account/${id}/`,
    },
    SHOPPING: {
      // Django uses shopping-list-recipe for the list container
      LIST: '/api/shopping-list-recipe/',
      CREATE: '/api/shopping-list-recipe/',
      UPDATE: (id: number) => `/api/shopping-list-recipe/${id}/`,
      DELETE: (id: number) => `/api/shopping-list-recipe/${id}/`,
      ENTRY: {
        // Django uses shopping-list-entry for individual items
        LIST: '/api/shopping-list-entry/',
        CREATE: '/api/shopping-list-entry/',
        UPDATE: (id: number) => `/api/shopping-list-entry/${id}/`,
        DELETE: (id: number) => `/api/shopping-list-entry/${id}/`,
      },
    },
  },
  
  // Modern API (Node/Express `ai/v1` surface)
  MODERN: {
    BASE: API_CONFIG.FASTAPI_BASE_URL,
    HEALTH: '/health',
    PRODUCTS: {
      LIST: '/ai/v1/products',
      DETAIL: (id: number) => `/ai/v1/products/${id}`,
      CREATE: '/ai/v1/products',
      UPDATE: (id: number) => `/ai/v1/products/${id}`,
      DELETE: (id: number) => `/ai/v1/products/${id}`,
      SCRAPE: (id: number) => `/ai/v1/products/${id}/scrape`,
      HISTORY: (id: number) => `/ai/v1/products/${id}/history`,
    },
    SCRAPING: {
      SCRAPE_URL: '/ai/v1/scrape/url',
      BATCH_SCRAPE: '/ai/v1/scrape/batch',
      STATUS: (jobId: string) => `/ai/v1/scrape/status/${jobId}`,
    },
    NUTRITION: {
      CALCULATE: '/ai/v1/nutrition/calculate',
      PRODUCT: (id: number) => `/ai/v1/nutrition/product/${id}`,
      ANALYZE: '/ai/v1/nutrition/analyze',
    },
    COSTS: {
      RECIPE: '/ai/v1/costs/recipe',
      ANALYSIS: (id: number) => `/ai/v1/costs/analysis/${id}`,
      PROFIT_MARGIN: '/ai/v1/costs/profit-margin',
      TRENDS: '/ai/v1/costs/trends',
    },
    SUPPLIERS: {
      LIST: '/ai/v1/suppliers',
      DETAIL: (id: number) => `/ai/v1/suppliers/${id}`,
      CREATE: '/ai/v1/suppliers',
      UPDATE: (id: number) => `/ai/v1/suppliers/${id}`,
      DELETE: (id: number) => `/ai/v1/suppliers/${id}`,
    },
  },
};

// HTTP Headers
export const getDefaultHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  
  if (token) {
    // Updated to use JWT Bearer authentication for the new API
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

// Build full URL
export const buildUrl = (baseUrl: string, endpoint: string): string => {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const cleanEndpoint = endpoint.replace(/^\//, '');
  return `${cleanBase}/${cleanEndpoint}`;
};

export default API_CONFIG;

