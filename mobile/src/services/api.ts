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
  private refreshToken: string | null = null;
  private requestCache: Map<string, { data: any; timestamp: number }> = new Map();
  private isRefreshing: boolean = false;

  /**
   * Set authentication tokens
   */
  setToken(token: string | null) {
    this.token = token;
  }

  setRefreshToken(refreshToken: string | null) {
    this.refreshToken = refreshToken;
  }

  /**
   * Get authentication token
   */
  getToken(): string | null {
    return this.token;
  }

  getRefreshToken(): string | null {
    return this.refreshToken;
  }

  /**
   * Clear authentication tokens
   */
  clearToken() {
    this.token = null;
    this.refreshToken = null;
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken || this.isRefreshing) {
      return false;
    }

    this.isRefreshing = true;

    try {
      const refreshUrl = buildUrl(API_CONFIG.FASTAPI_BASE_URL, '/ai/v1/auth/refresh');
      const response = await fetch(refreshUrl, {
        method: 'POST',
        headers: getDefaultHeaders(),
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const data = await response.json();
      
      if (data.success && data.data?.accessToken) {
        this.token = data.data.accessToken;
        console.log('🔄 Token refreshed successfully');
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('❌ Token refresh failed:', error);
      this.clearToken();
      return false;
    } finally {
      this.isRefreshing = false;
    }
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
    
    // Debug logging for token
    if (this.token) {
      console.log('🔑 API Request with token:', { 
        hasToken: !!this.token, 
        tokenLength: this.token.length,
        hasAuthHeader: !!requestHeaders.Authorization 
      });
    } else {
      console.warn('⚠️ API Request without token');
    }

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
        
        // Handle 401 Unauthorized - try to refresh token
        if (response.status === 401 && this.refreshToken && !this.isRefreshing) {
          console.log('🔄 Token expired, attempting refresh...');
          const refreshed = await this.refreshAccessToken();
          
          if (refreshed) {
            console.log('🔄 Retrying request with new token...');
            // Retry the original request with the new token
            return this.request<T>(url, options);
          } else {
            console.log('❌ Token refresh failed, user needs to re-login');
            // Clear tokens and return error
            this.clearToken();
            return {
              error: 'Session expired. Please log in again.',
              status: 401,
              success: false,
            };
          }
        }
        
        // Retry logic for server errors
        if (retries > 0 && response.status >= 500) {
          console.log(`🔄 Retrying (${retries} attempts left)...`);
          await this.delay(API_CONFIG.RETRY_DELAY);
          return this.request<T>(url, { ...options, retries: retries - 1 });
        }

        // Extract error message from various possible structures
        let errorMessage = 'Request failed';
        if (responseData.message) {
          errorMessage = responseData.message;
        } else if (responseData.detail) {
          errorMessage = responseData.detail;
        } else if (responseData.error) {
          if (typeof responseData.error === 'string') {
            errorMessage = responseData.error;
          } else if (responseData.error.message) {
            errorMessage = responseData.error.message;
          }
        }
        
        return {
          error: errorMessage,
          status: response.status,
          success: false,
          // Include full error object for detailed error handling
          errorData: responseData.error || responseData,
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
    const url = buildUrl(API_ENDPOINTS.MODERN.BASE, endpoint);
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
      const url = buildUrl(API_ENDPOINTS.MODERN.BASE, API_ENDPOINTS.MODERN.HEALTH);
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

