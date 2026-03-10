/**
 * API Configuration
 * FastAPI backend only (Django/Express removed).
 */

const getEnvVar = (key: string, defaultValue: string): string => {
  // @ts-ignore - Expo env vars
  return process.env[key] || defaultValue;
};

const FASTAPI_BASE_URL_DEFAULT = 'https://zintli.app';
const fastApiBaseUrl = getEnvVar('FASTAPI_BASE_URL', FASTAPI_BASE_URL_DEFAULT);

export const API_CONFIG = {
  BASE_URL: fastApiBaseUrl,
  REQUEST_TIMEOUT: 30000,
  UPLOAD_TIMEOUT: 120000,
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000,
  CACHE_EXPIRY: 5 * 60 * 1000,
  OFFLINE_DATA_MAX_AGE: 96 * 60 * 60 * 1000,
  ENABLE_AI_SCRAPING: getEnvVar('ENABLE_AI_SCRAPING', 'false') === 'true',
  ENABLE_OFFLINE_MODE: getEnvVar('ENABLE_OFFLINE_MODE', 'true') === 'true',
  ENABLE_ANALYTICS: getEnvVar('ENABLE_ANALYTICS', 'false') === 'true',
};

export const API_ENDPOINTS = {
  BASE: fastApiBaseUrl,
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    LOGOUT: '/api/v1/auth/logout',
    REFRESH: '/api/v1/auth/refresh',
    ME: '/api/v1/auth/me',
    ORGANIZATION_NAME_AVAILABLE: '/api/v1/auth/organization-name-available',
    SIGNUP: '/api/v1/auth/signup',
  },
  ORGANIZATIONS: {
    LIST: '/api/v1/organizations',
    CREATE: '/api/v1/organizations',
    UPDATE: (id: string) => `/api/v1/organizations/${id}`,
  },
  SETTINGS: {
    ORGANIZATION: '/api/v1/settings/organization',
    PROFILE: '/api/v1/settings/profile',
  },
  USERS: {
    LIST: '/api/v1/users',
    ROLES: '/api/v1/users/roles',
    LOCATIONS: '/api/v1/users/locations',
    DETAIL: (id: string) => `/api/v1/users/${id}`,
    CREATE: '/api/v1/users',
    UPDATE: (id: string) => `/api/v1/users/${id}`,
    DELETE: (id: string) => `/api/v1/users/${id}`,
  },
  LOCATIONS: {
    LIST: '/api/v1/locations',
    DETAIL: (id: string) => `/api/v1/locations/${id}`,
    CREATE: '/api/v1/locations',
    UPDATE: (id: string) => `/api/v1/locations/${id}`,
    DELETE: (id: string) => `/api/v1/locations/${id}`,
  },
  RECIPES: {
    LIST: '/api/v1/recipes',
    DETAIL: (id: string) => `/api/v1/recipes/${id}`,
    CREATE: '/api/v1/recipes',
    UPDATE: (id: string) => `/api/v1/recipes/${id}`,
    DELETE: (id: string) => `/api/v1/recipes/${id}`,
  },
  FOOD: {
    LIST: '/api/v1/ingredients',
    DETAIL: (id: string) => `/api/v1/ingredients/${id}`,
    CREATE: '/api/v1/ingredients',
    UPDATE: (id: string) => `/api/v1/ingredients/${id}`,
    DELETE: (id: string) => `/api/v1/ingredients/${id}`,
    LOOKUP_BARCODE: '/api/v1/ingredients/pool/lookup',
    SUPPLIER_POOL_PRODUCTS: (supplierId: string) => `/api/v1/ingredients/pool/suppliers/${supplierId}/products`,
    ALLOCATE: (locationId: string) => `/api/v1/ingredients/locations/${locationId}/allocate`,
  },
  UNITS: {
    LIST: '/api/v1/ingredients/units',
  },
  SHOPPING: {
    LIST: '/api/v1/shopping-lists',
    DETAIL: (id: string) => `/api/v1/shopping-lists/${id}`,
    CREATE: '/api/v1/shopping-lists',
    UPDATE: (id: string) => `/api/v1/shopping-lists/${id}`,
    DELETE: (id: string) => `/api/v1/shopping-lists/${id}`,
    ITEMS: (id: string) => `/api/v1/shopping-lists/${id}/items`,
    ITEM: (listId: string, itemId: string) => `/api/v1/shopping-lists/${listId}/items/${itemId}`,
  },
  SUPPLIERS: {
    LIST: '/api/v1/suppliers',
    DETAIL: (id: string) => `/api/v1/suppliers/${id}`,
    CREATE: '/api/v1/suppliers',
    UPDATE: (id: string) => `/api/v1/suppliers/${id}`,
    DELETE: (id: string) => `/api/v1/suppliers/${id}`,
    ACCOUNTS: (id: string) => `/api/v1/suppliers/${id}/accounts`,
    ACCOUNT: (supplierId: string, accountId: string) => `/api/v1/suppliers/${supplierId}/accounts/${accountId}`,
    LOGO_UPLOAD: (id: string) => `/api/v1/suppliers/${id}/logo`,
    LOGO_DELETE: (id: string) => `/api/v1/suppliers/${id}/logo`,
  },
  ORDERS: {
    LIST: '/api/v1/orders',
    DETAIL: (id: string) => `/api/v1/orders/${id}`,
    CREATE: '/api/v1/orders',
    UPDATE: (id: string) => `/api/v1/orders/${id}`,
    DELETE: (id: string) => `/api/v1/orders/${id}`,
  },
  REPORTS: {
    TYPES: '/api/v1/reports/types',
    SUMMARY: '/api/v1/reports/summary',
    ORDERS_SUMMARY: '/api/v1/reports/orders-summary',
  },
  DASHBOARD: {
    COUNTS: '/api/v1/dashboard/counts',
  },
  TAX_RATES: '/api/v1/tax-rates',
  HEALTH: '/health',
};

export const getDefaultHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const buildUrl = (baseUrl: string, endpoint: string): string => {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const cleanEndpoint = endpoint.replace(/^\//, '');
  return `${cleanBase}/${cleanEndpoint}`;
};

export default API_CONFIG;
