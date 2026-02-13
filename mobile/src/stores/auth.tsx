import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthState, User, Site } from '../types';
import apiService from '../services/api';
import { API_CONFIG, API_ENDPOINTS, buildUrl } from '../config/api';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  selectSite: (site: Site) => void;
  updateUser: (user: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; site: Site } }
  | { type: 'LOGIN_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'SELECT_SITE'; payload: Site }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: AuthState = {
  user: null,
  currentSite: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        currentSite: action.payload.site,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'LOGIN_FAILURE':
      return {
        ...state,
        user: null,
        currentSite: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        currentSite: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case 'SELECT_SITE':
      return {
        ...state,
        currentSite: action.payload,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: state.user ? { ...state.user, ...action.payload } : null,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    default:
      return state;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Load stored auth state on app start - CRITICAL: This must complete before any API calls
  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user');
      const storedSite = await AsyncStorage.getItem('currentSite');
      const storedToken = await AsyncStorage.getItem('token');
      const storedRefreshToken = await AsyncStorage.getItem('refreshToken');
      
      console.log('🔍 Loading stored auth:', {
        hasUser: !!storedUser,
        hasSite: !!storedSite,
        hasToken: !!storedToken,
        hasRefreshToken: !!storedRefreshToken,
        tokenLength: storedToken?.length || 0,
        refreshTokenLength: storedRefreshToken?.length || 0,
      });
      
      // CRITICAL: Always load tokens FIRST if they exist, even if user/site are missing
      // This ensures API calls can work even if user/site data is missing
      if (storedToken) {
        apiService.setToken(storedToken);
        console.log('🔑 Token loaded from storage and set in API service');
        
        // Verify token was actually set
        const verifyToken = apiService.getToken();
        if (!verifyToken || verifyToken !== storedToken) {
          console.error('❌ CRITICAL: Token was not properly set in API service!');
          console.error('❌ Expected:', storedToken.substring(0, 20) + '...');
          console.error('❌ Got:', verifyToken?.substring(0, 20) + '...' || 'null');
        } else {
          console.log('✅ Token verified in API service');
        }
      } else {
        console.warn('⚠️ No token found in storage - user needs to log in');
      }
      
      if (storedRefreshToken) {
        apiService.setRefreshToken(storedRefreshToken);
        console.log('🔄 Refresh token loaded from storage');
        
        // Verify refresh token was set
        const verifyRefreshToken = apiService.getRefreshToken();
        if (!verifyRefreshToken || verifyRefreshToken !== storedRefreshToken) {
          console.error('❌ CRITICAL: Refresh token was not properly set in API service!');
        } else {
          console.log('✅ Refresh token verified in API service');
        }
      }
      
      if (storedUser && storedSite) {
        const user = JSON.parse(storedUser);
        const site = JSON.parse(storedSite);
        
        dispatch({ type: 'LOGIN_SUCCESS', payload: { user, site } });
        console.log('✅ Auth state restored');
      } else if (storedToken) {
        // If we have a token but no user/site, we're still authenticated
        // Just don't dispatch login success, but tokens are loaded
        console.log('⚠️ Token found but user/site missing - tokens loaded anyway');
      }
    } catch (error) {
      console.error('❌ Error loading stored auth:', error);
    }
  };

  const login = async (email: string, password: string) => {
    console.log('🚀 Starting login process for:', email);
    dispatch({ type: 'LOGIN_START' });
    
    try {
      const base = API_CONFIG.BASE_URL;
      const loginPath = API_ENDPOINTS.AUTH.LOGIN;
const loginUrl = buildUrl(base, loginPath);
      console.log('📡 Making login request to:', loginUrl);
      const response = await apiService.request(loginUrl, {
        method: 'POST',
        body: { email, password },
      });

      console.log('📡 Login response received:', {
        success: response.success,
        hasData: !!response.data,
        responseKeys: response.data ? Object.keys(response.data) : [],
        responseData: JSON.stringify(response.data).substring(0, 200)
      });

      if (!response.success) {
        throw new Error(response.error || 'Login failed');
      }

      // API returns: { tokens: {...}, user: {...} }
      // API service wraps it as: { success: true, data: { token, user }, status: 200 }
      // So response.data is { token: "...", user: {...} }
      const responseData = response.data;
      
      console.log('🔍 Parsing response data:', {
        hasResponseData: !!responseData,
        responseDataType: typeof responseData,
        hasToken: !!responseData?.token,
        hasUser: !!responseData?.user,
        hasData: !!responseData?.data,
        keys: responseData ? Object.keys(responseData) : []
      });
      
      // Handle both old format (nested) and new format (flat)
      let token: string | undefined;
      let user: any;
      
      if (responseData?.tokens?.accessToken) {
        // FastAPI format: { user, tokens: { accessToken, refreshToken, expiresIn } }
        token = responseData.tokens.accessToken;
        user = responseData.user;
        if (responseData.tokens.refreshToken) {
          apiService.setRefreshToken(responseData.tokens.refreshToken);
          await AsyncStorage.setItem('refreshToken', responseData.tokens.refreshToken);
          console.log('🔄 Refresh token stored (FastAPI format)');
        }
      } else if (responseData?.data?.tokens?.accessToken) {
        // Nested format: { success: true, data: { user, tokens: { accessToken, refreshToken } } }
        token = responseData.data.tokens.accessToken;
        user = responseData.data.user;
        if (responseData.data.tokens.refreshToken) {
          apiService.setRefreshToken(responseData.data.tokens.refreshToken);
          await AsyncStorage.setItem('refreshToken', responseData.data.tokens.refreshToken);
          console.log('🔄 Refresh token stored (nested format)');
        }
      } else if (responseData?.token) {
        // API format: { tokens: {...}, user: {...} }
        token = responseData.token;
        user = responseData.user;
        console.log('Token found in response.data');
      } else if (responseData?.data?.token) {
        // Double-wrapped: { data: { token, user } }
        token = responseData.data.token;
        user = responseData.data.user;
        console.log('✅ Using double-wrapped format');
      } else {
        console.error('❌ Could not find token in response:', {
          responseData,
          hasToken: !!responseData?.token,
          hasData: !!responseData?.data,
          allKeys: responseData ? Object.keys(responseData) : []
        });
        throw new Error('Invalid login response format - no token found. Response: ' + JSON.stringify(responseData));
      }
      
      console.log('🔍 Login response data:', {
        hasUser: !!user,
        hasToken: !!token,
        userId: user?.id,
        userEmail: user?.email
      });
      
      if (!user || !token) {
        throw new Error('Invalid login response format - missing user or token');
      }
      
      // Set the token in the API service
      apiService.setToken(token);
      await AsyncStorage.setItem('token', token);
      console.log('🔑 Token stored and set in API service');
      
      // Verify token was set
      const verifyToken = apiService.getToken();
      console.log('🔍 Token verification after login:', { 
        set: !!verifyToken, 
        length: verifyToken?.length || 0,
        matches: verifyToken === token
      });
      
      if (!verifyToken) {
        throw new Error('Failed to set authentication token');
      }
      
      // Store auth state
      await AsyncStorage.setItem('user', JSON.stringify(user));
      
      // Create a default site from the user's organization (address may be object from API)
      const addr = user.organization?.address;
      const addressStr = addr == null ? '' : typeof addr === 'string' ? addr : (addr?.raw ?? [addr?.city, addr?.region, addr?.postalCode, addr?.country].filter(Boolean).join(', ') ?? '');
      const site = {
        id: user.organization?.id || 'default',
        name: user.organization?.name || 'Default Site',
        address: addressStr,
      };
      
      await AsyncStorage.setItem('currentSite', JSON.stringify(site));
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, site } });
      console.log('✅ Login successful - user authenticated');
    } catch (error: any) {
      const errorMessage = error?.message || error?.toString() || 'Login failed';
      console.error('❌ Login error:', errorMessage);
      console.error('❌ Error details:', error);
      console.error('❌ Error stack:', error?.stack);
      dispatch({ type: 'LOGIN_FAILURE', payload: errorMessage });
    }
  };

  const logout = async () => {
    try {
      // Clear stored auth state
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('currentSite');
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('refreshToken');
      
      // Clear tokens from API service
      apiService.clearToken();
      
      dispatch({ type: 'LOGOUT' });
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const selectSite = (site: Site) => {
    dispatch({ type: 'SELECT_SITE', payload: site });
    // Store selected site
    AsyncStorage.setItem('currentSite', JSON.stringify(site));
  };

  const updateUser = (userData: Partial<User>) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
    // Update stored user data
    if (state.user) {
      const updatedUser = { ...state.user, ...userData };
      AsyncStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    ...state,
    login,
    logout,
    selectSite,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
