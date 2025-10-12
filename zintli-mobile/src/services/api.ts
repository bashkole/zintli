/**
 * API Service
 * Handles all API requests with automatic retry, caching, and offline support
 */

import { API_CONFIG, API_ENDPOINTS, getDefaultHeaders, buildUrl } from '../config/api';

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
  success: boolean;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  cache?: boolean;
}

class ApiService {
  private token: string | null = null;
  private requestCache: Map<string, { data: any; timestamp: number }> = new Map();

  /**
   * Set authentication token
   */
  setToken(token: string | null) {
    this.token = token;
  }

  /**
   * Get authentication token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Clear authentication token
   */
  clearToken() {
    this.token = null;
  }

  /**
   * Make an API request
   */
  async request<T = any>(
    url: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const {
      method = 'GET',
      body,
      headers = {},
      timeout = API_CONFIG.REQUEST_TIMEOUT,
      retries = API_CONFIG.MAX_RETRIES,
      cache = false,
    } = options;

    // Log API request
    console.log(`🌐 API Request: ${method} ${url}`);
    if (body) {
      console.log(`📦 Request body:`, body);
    }

    // Check cache for GET requests
    if (method === 'GET' && cache) {
      const cached = this.getFromCache(url);
      if (cached) {
        console.log(`💾 Cache hit: ${url}`);
        return {
          data: cached,
          status: 200,
          success: true,
        };
      }
    }

    // Build request
    const requestHeaders = {
      ...getDefaultHeaders(this.token || undefined),
      ...headers,
    };

    const requestOptions: RequestInit = {
      method,
      headers: requestHeaders,
    };

    if (body && method !== 'GET') {
      requestOptions.body = JSON.stringify(body);
    }

    // Make request with timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const startTime = Date.now();
      const response = await fetch(url, {
        ...requestOptions,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error(`❌ API Error: ${method} ${url}`);
        console.error(`❌ Status: ${response.status}`);
        console.error(`❌ Response:`, responseData);
        console.error(`❌ Duration: ${duration}ms`);
        
        // Retry logic
        if (retries > 0 && response.status >= 500) {
          console.log(`🔄 Retrying (${retries} attempts left)...`);
          await this.delay(API_CONFIG.RETRY_DELAY);
          return this.request<T>(url, { ...options, retries: retries - 1 });
        }

        return {
          error: responseData.message || responseData.detail || 'Request failed',
          status: response.status,
          success: false,
        };
      }

      // Log success
      console.log(`✅ API Success: ${method} ${url}`);
      console.log(`✅ Status: ${response.status}`);
      console.log(`✅ Duration: ${duration}ms`);
      if (responseData) {
        console.log(`✅ Response:`, typeof responseData === 'object' ? JSON.stringify(responseData).substring(0, 200) : responseData);
      }

      // Cache successful GET requests
      if (method === 'GET' && cache) {
        this.addToCache(url, responseData);
      }

      return {
        data: responseData,
        status: response.status,
        success: true,
      };
    } catch (error: any) {
      console.error(`❌ Network Error: ${method} ${url}`);
      console.error(`❌ Error:`, error.message);
      
      // Retry on network errors
      if (retries > 0) {
        console.log(`🔄 Retrying (${retries} attempts left)...`);
        await this.delay(API_CONFIG.RETRY_DELAY);
        return this.request<T>(url, { ...options, retries: retries - 1 });
      }

      return {
        error: error.message || 'Network error',
        status: 0,
        success: false,
      };
    }
  }

  /**
   * Django API requests
   */
  async djangoRequest<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const url = buildUrl(API_ENDPOINTS.DJANGO.BASE, endpoint);
    return this.request<T>(url, options);
  }

  /**
   * FastAPI requests
   */
  async fastApiRequest<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const url = buildUrl(API_ENDPOINTS.FASTAPI.BASE, endpoint);
    return this.request<T>(url, options);
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const djangoUrl = buildUrl(API_ENDPOINTS.DJANGO.BASE, '/api/');
      const djangoResponse = await fetch(djangoUrl, { 
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      return djangoResponse.ok;
    } catch {
      return false;
    }
  }

  /**
   * FastAPI health check
   */
  async fastApiHealthCheck(): Promise<boolean> {
    if (!API_CONFIG.ENABLE_AI_SCRAPING) {
      return false;
    }
    
    try {
      const url = buildUrl(API_ENDPOINTS.FASTAPI.BASE, API_ENDPOINTS.FASTAPI.HEALTH);
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Cache management
   */
  private getFromCache(url: string): any | null {
    const cached = this.requestCache.get(url);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > API_CONFIG.CACHE_EXPIRY;
    if (isExpired) {
      this.requestCache.delete(url);
      return null;
    }

    return cached.data;
  }

  private addToCache(url: string, data: any) {
    this.requestCache.set(url, {
      data,
      timestamp: Date.now(),
    });
  }

  clearCache() {
    this.requestCache.clear();
  }

  /**
   * Utility: Delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;

