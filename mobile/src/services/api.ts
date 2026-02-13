/**
 * API Service
 * Handles all API requests with automatic retry, caching, and offline support
 */

import { API_CONFIG, API_ENDPOINTS, getDefaultHeaders, buildUrl } from '../config/api';
import { navigationEmitter } from '../utils/navigation';

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  errorData?: unknown;
  status: number;
  success: boolean;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  skipRedirectOn401?: boolean; // Skip redirect to login on 401 errors
  body?: any;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  cache?: boolean;
  hasRetried?: boolean; // Internal flag to prevent infinite retry loops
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
   * Handle authentication failure by clearing tokens and redirecting to login
   */
  private async handleAuthFailure(): Promise<void> {
    try {
      console.log('🚪 Handling authentication failure - clearing tokens and redirecting to login');
      
      // Clear tokens
      this.clearToken();
      this.clearCache();
      
      // Clear tokens from AsyncStorage
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.default.multiRemove(['token', 'access_token', 'refreshToken', 'refresh_token', 'user', 'currentSite']);
      
      // Emit event to redirect to login
      navigationEmitter.redirectToLogin();
    } catch (error) {
      console.error('❌ Error handling auth failure:', error);
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken || this.isRefreshing) {
      console.log('🔄 Cannot refresh: refreshToken exists:', !!this.refreshToken, 'isRefreshing:', this.isRefreshing);
      return false;
    }

    this.isRefreshing = true;

    try {
      const refreshUrl = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.AUTH.REFRESH);
      console.log('🔄 Attempting token refresh at:', refreshUrl);
      
      const response = await fetch(refreshUrl, {
        method: 'POST',
        headers: getDefaultHeaders(),
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      const responseData = await response.json().catch(() => ({}));
      
      console.log('🔄 Refresh response:', {
        status: response.status,
        ok: response.ok,
        hasData: !!responseData,
        success: responseData?.success,
        hasAccessToken: !!responseData?.data?.accessToken
      });

      if (!response.ok) {
        const errorMsg = responseData?.error || responseData?.message || 'Token refresh failed';
        console.error('❌ Token refresh failed:', errorMsg, 'Status:', response.status);
        // Clear refresh token if it's invalid
        if (response.status === 401 || response.status === 403) {
          console.log('🗑️ Clearing invalid refresh token');
          this.refreshToken = null;
          try {
            const AsyncStorage = await import('@react-native-async-storage/async-storage');
            await AsyncStorage.default.removeItem('refreshToken');
            await AsyncStorage.default.removeItem('refresh_token');
          } catch (e) {
            // Ignore storage errors
          }
        }
        return false;
      }

      const accessToken = responseData.tokens?.accessToken ?? responseData.data?.accessToken;
      const newRefreshToken = responseData.tokens?.refreshToken ?? responseData.data?.refreshToken;
      if (accessToken) {
        this.token = accessToken;
        console.log('✅ Token refreshed successfully, new token length:', accessToken.length);
        try {
          const AsyncStorage = await import('@react-native-async-storage/async-storage');
          await AsyncStorage.default.setItem('token', accessToken);
        } catch (e) {
          console.warn('⚠️ Failed to save new access token:', e);
        }
        if (newRefreshToken) {
          this.refreshToken = newRefreshToken;
          try {
            const AsyncStorage = await import('@react-native-async-storage/async-storage');
            await AsyncStorage.default.setItem('refreshToken', newRefreshToken);
          } catch (e) {
            console.warn('⚠️ Failed to save new refresh token:', e);
          }
        }
        return true;
      }
      console.warn('⚠️ Refresh response missing accessToken');
      return false;
    } catch (error) {
      console.error('❌ Token refresh error:', error instanceof Error ? error.message : error);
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

    // Ensure token is loaded from storage if not already set (fallback for race conditions)
    if (!this.token) {
      try {
        const AsyncStorage = await import('@react-native-async-storage/async-storage');
        const storedToken = await AsyncStorage.default.getItem('token') || 
                           await AsyncStorage.default.getItem('access_token');
        if (storedToken) {
          this.token = storedToken;
          console.log('🔑 Token loaded from storage in API request fallback');
          
          // Verify token was set
          if (!this.token) {
            console.error('❌ CRITICAL: Token was not set after loading from storage!');
          }
        } else {
          console.warn('⚠️ No token found in storage during API request fallback');
          console.warn('⚠️ This request will fail with 401 if endpoint requires authentication');
        }
        const storedRefreshToken = await AsyncStorage.default.getItem('refreshToken') || 
                                  await AsyncStorage.default.getItem('refresh_token');
        if (storedRefreshToken) {
          this.refreshToken = storedRefreshToken;
          console.log('🔄 Refresh token loaded from storage in API request fallback');
        }
      } catch (error) {
        console.error('❌ Failed to load token from storage in fallback:', error);
      }
    }
    
    // Final check: Log token status before making request
    if (!this.token && method !== 'GET' || (method === 'GET' && url.includes('/api/'))) {
      console.warn('⚠️ Making API request without token:', {
        url,
        method,
        hasToken: !!this.token,
        willFail: url.includes('/api/') && !url.includes('/api/auth/login'),
      });
    }

    // Log API request
    console.log(`🌐 API Request: ${method} ${url}`);
    if (body) {
      console.log(`📦 Request body:`, body);
    }

    // Check cache for GET requests
    if (method === 'GET' && cache) {
      const cached = this.getFromCache(url);
      if (cached) {
        // Don't return cached HTML login pages - clear cache and make fresh request
        const isCachedHtml = cached && typeof cached === 'object' && 
          cached.html && 
          typeof cached.html === 'string' && 
          cached.html.length > 1000 &&
          (cached.html.includes('<!DOCTYPE html>') || cached.html.includes('<html>'));
        
        if (isCachedHtml) {
          console.warn(`⚠️ Cached response is HTML login page, clearing cache and making fresh request: ${url}`);
          this.requestCache.delete(url);
          // Continue to make fresh request below
        } else {
          console.log(`💾 Cache hit: ${url}`);
          return {
            data: cached,
            status: 200,
            success: true,
          };
        }
      }
    }

    // Build request
    const requestHeaders = {
      ...getDefaultHeaders(this.token || undefined),
      ...headers,
    };
    
    // Debug logging for token
    if (this.token) {
      const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
      const headerPreview = authHeader ? authHeader.substring(0, 30) + '...' : 'missing';
      console.log('🔑 API Request with token:', { 
        hasToken: !!this.token, 
        tokenLength: this.token.length,
        tokenPreview: this.token.substring(0, 20) + '...',
        hasAuthHeader: !!authHeader,
        authHeaderPreview: headerPreview,
        allHeaders: Object.keys(requestHeaders)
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

      // Check content type before parsing
      const contentType = response.headers.get('content-type') || '';
      const isJSON = contentType.includes('application/json');
      
      // Handle 204 No Content responses (successful DELETE operations)
      if (response.status === 204) {
        console.log(`✅ API Success (204 No Content): ${method} ${url}`);
        return {
          data: undefined,
          status: 204,
          success: true,
        };
      }
      
      // If not JSON, try to detect HTML responses
      let responseData: any = {};
      if (isJSON) {
        responseData = await response.json().catch(() => ({}));
      } else {
        const text = await response.text().catch(() => '');
        // If it's HTML (login page), parse it as JSON to get the structure
        if (text.includes('<!DOCTYPE html>') || text.includes('<html>') || text.includes('Sign In')) {
          try {
            // Try to parse as JSON
            responseData = JSON.parse(text);
          } catch {
            // If not JSON, create an error object - use server-unavailable message for 5xx gateway errors
            const isGatewayError = response.status >= 502 && response.status <= 504;
            responseData = { 
              html: text.substring(0, 500),
              form: {},
              error: isGatewayError 
                ? 'Server unavailable. Please try again later.' 
                : 'Received HTML response instead of JSON - authentication may have failed'
            };
          }
        } else {
          // Try to parse as JSON anyway
          try {
            responseData = JSON.parse(text);
          } catch {
            const raw = text.substring(0, 200).trim();
            const is500PlainText = response.status === 500 && (raw === 'Internal Server Error' || /^Internal Server Error$/i.test(raw));
            responseData = {
              error: is500PlainText ? 'Server error. Please try again later.' : 'Invalid response format',
              raw,
            };
          }
        }
      }

      if (!response.ok) {
        const errorMsg = typeof responseData?.error === 'string' 
          ? responseData.error 
          : responseData?.error?.message || responseData?.message || responseData?.detail || 'Unknown error';
        
        console.error(`❌ API Error: ${method} ${url}`);
        console.error(`❌ Status: ${response.status}`);
        console.error(`❌ Error Message: ${errorMsg}`);
        console.error(`❌ Full Response:`, JSON.stringify(responseData, null, 2));
        console.error(`❌ Duration: ${duration}ms`);
        
        // Handle 401 Unauthorized - try to refresh token (only once per request)
        if (response.status === 401) {
          console.log('🔄 Received 401 error, checking refresh token availability...');
          console.log('🔍 Refresh token check:', { 
            hasRefreshToken: !!this.refreshToken, 
            refreshTokenLength: this.refreshToken?.length || 0,
            isRefreshing: this.isRefreshing,
            hasRetried: options.hasRetried
          });
          
          if (this.refreshToken && !this.isRefreshing && !options.hasRetried) {
            console.log('🔄 Attempting token refresh...');
            
            const refreshed = await this.refreshAccessToken();
            
            if (refreshed) {
              console.log('✅ Token refreshed successfully, retrying request...');
              // Save the new token to storage
              try {
                const AsyncStorage = await import('@react-native-async-storage/async-storage');
                if (this.token) {
                  await AsyncStorage.default.setItem('token', this.token);
                  console.log('💾 New token saved to storage');
                }
              } catch (storageError) {
                console.warn('⚠️ Failed to save refreshed token to storage:', storageError);
              }
              
              // Retry the original request with the new token (mark as retried to prevent infinite loop)
              return this.request<T>(url, { ...options, hasRetried: true });
            } else {
              console.log('❌ Token refresh failed - refresh token may be invalid or expired');
              // Only redirect if skipRedirectOn401 is not set
              if (!options.skipRedirectOn401) {
                await this.handleAuthFailure();
              }
              return {
                error: 'Session expired. Please log in again.',
                status: 401,
                success: false,
              };
            }
          } else {
            // If we already retried or refresh token doesn't exist, clear tokens and redirect
            // Unless skipRedirectOn401 is set (for endpoints that want to handle 401 gracefully)
            if (options.skipRedirectOn401) {
              console.warn('⚠️ Authentication failed (401), but skipping redirect per request option');
              return {
                error: 'Authentication failed',
                status: 401,
                success: false,
              };
            }
            
            if (!this.refreshToken) {
              console.warn('⚠️ No refresh token available - cannot refresh session');
            } else if (this.isRefreshing) {
              console.warn('⚠️ Token refresh already in progress - waiting...');
            } else if (options.hasRetried) {
              console.warn('⚠️ Already retried this request - giving up');
            }
            
            console.warn('⚠️ Authentication failed. Redirecting to login...');
            await this.handleAuthFailure();
            return {
              error: 'No valid session. Please log in again.',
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
        
        // Try top-level message/detail first
        if (responseData.message) {
          errorMessage = responseData.message;
        } else if (responseData.detail) {
          const d = responseData.detail;
          if (Array.isArray(d)) {
            errorMessage = d.map((e: any) => e?.msg ?? e?.message ?? String(e)).filter(Boolean).join('; ') || 'Validation failed';
          } else if (typeof d === 'string') {
            errorMessage = d;
          } else {
            errorMessage = (d as any)?.msg ?? (d as any)?.message ?? 'Validation failed';
          }
        } else if (responseData.error) {
          if (typeof responseData.error === 'string') {
            errorMessage = responseData.error;
          } else if (responseData.error.message) {
            errorMessage = responseData.error.message;
          }
        } else {
          // Handle field-level validation errors (e.g. {"field": ["error message"]})
          const fieldErrors: string[] = [];
          for (const key in responseData) {
            if (Array.isArray(responseData[key])) {
              // API may return field errors as arrays
              fieldErrors.push(`${key}: ${responseData[key].join(', ')}`);
            } else if (typeof responseData[key] === 'string') {
              fieldErrors.push(`${key}: ${responseData[key]}`);
            }
          }
          if (fieldErrors.length > 0) {
            errorMessage = fieldErrors.join('; ');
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

      // Check if response is HTML login page (authentication failure)
      // Be very conservative to avoid false positives
      const hasHtmlContent = responseData && typeof responseData === 'object' && 
        responseData.html && 
        typeof responseData.html === 'string' && 
        responseData.html.length > 1000 && // HTML should be substantial
        (responseData.html.includes('<!DOCTYPE html>') || responseData.html.includes('<html>')) &&
        (responseData.html.includes('Sign In') || responseData.html.includes('login') || responseData.html.includes('password'));
      
      const hasLoginForm = responseData && typeof responseData === 'object' && 
        responseData.form && 
        responseData.form.fields && 
        responseData.form.fields.login &&
        responseData.form.fields.password;
      
      // Only treat as HTML login page if:
      // 1. We have substantial HTML content with login indicators AND login form structure
      // 2. AND the content-type is not JSON (additional safety check)
      // 3. AND skipRedirectOn401 is not set (to allow graceful handling)
      // This prevents false positives on valid JSON responses
      if (hasHtmlContent && hasLoginForm && !isJSON) {
        console.warn(`⚠️ API returned HTML login page instead of JSON: ${method} ${url}`);
        console.warn(`⚠️ Status: ${response.status}`);
        console.warn(`⚠️ Content-Type: ${contentType}`);
        console.warn(`⚠️ This usually means authentication failed or token is invalid`);
        // Return as error but don't automatically trigger redirect if skipRedirectOn401 is set
        return {
          data: responseData,
          status: response.status === 200 ? 401 : response.status, // Treat as 401 even if status is 200
          success: false,
          error: options.skipRedirectOn401 
            ? 'Authentication failed - received HTML login page (handling gracefully)'
            : 'Authentication failed - received HTML login page instead of JSON response'
        };
      }

      // Log success
      console.log(`✅ API Success: ${method} ${url}`);
      console.log(`✅ Status: ${response.status}`);
      console.log(`✅ Duration: ${duration}ms`);
      if (responseData) {
        console.log(`✅ Response:`, typeof responseData === 'object' ? JSON.stringify(responseData).substring(0, 200) : responseData);
      }

      // Cache successful GET requests (but NOT HTML responses)
      if (method === 'GET' && cache) {
        // Don't cache HTML login pages
        const isHtmlResponse = responseData && typeof responseData === 'object' && 
          responseData.html && 
          typeof responseData.html === 'string' && 
          responseData.html.length > 1000 &&
          (responseData.html.includes('<!DOCTYPE html>') || responseData.html.includes('<html>'));
        
        if (!isHtmlResponse) {
          this.addToCache(url, responseData);
        } else {
          console.warn(`⚠️ Not caching HTML response for: ${url}`);
          // Clear any existing cache for this URL
          this.requestCache.delete(url);
        }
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
   * API request to backend (FastAPI). Builds URL from API_CONFIG.BASE_URL + endpoint.
   */
  async apiRequest<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const url = buildUrl(API_CONFIG.BASE_URL, endpoint);
    return this.request<T>(url, options);
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const url = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.HEALTH);
      const res = await fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * Backend health check (optional feature flag)
   */
  async fastApiHealthCheck(): Promise<boolean> {
    if (!API_CONFIG.ENABLE_AI_SCRAPING) return false;
    return this.healthCheck();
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

