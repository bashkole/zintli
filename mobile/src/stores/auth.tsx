import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthState, User, Site } from '../types';
import apiService from '../services/api';
import { API_CONFIG, buildUrl } from '../config/api';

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

  // Load stored auth state on app start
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
      });
      
      // Always load tokens if they exist, even if user/site are missing
      if (storedToken) {
        apiService.setToken(storedToken);
        console.log('🔑 Token loaded from storage');
      }
      if (storedRefreshToken) {
        apiService.setRefreshToken(storedRefreshToken);
        console.log('🔄 Refresh token loaded from storage');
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
      const loginUrl = buildUrl(API_CONFIG.FASTAPI_BASE_URL, '/ai/v1/auth/login');
      console.log('📡 Making login request to:', loginUrl);
      const response = await apiService.request(loginUrl, {
        method: 'POST',
        body: { email, password },
      });

      console.log('📡 Login response received:', {
        success: response.success,
        hasData: !!response.data,
        dataSuccess: response.data?.success
      });

      if (!response.success || !response.data?.success) {
        throw new Error(response.error || response.data?.message || 'Login failed');
      }

      // The API service returns the full server response as response.data
      // Server response structure: { success: true, data: { user, tokens } }
      const { user, tokens } = response.data.data;
      
      console.log('🔍 Login response data:', {
        hasUser: !!user,
        hasTokens: !!tokens,
        hasAccessToken: !!tokens?.accessToken,
        hasRefreshToken: !!tokens?.refreshToken
      });
      
      if (!user || !tokens) {
        throw new Error('Invalid login response format');
      }
      
      // Set the JWT tokens in the API service
      if (tokens?.accessToken) {
        apiService.setToken(tokens.accessToken);
        await AsyncStorage.setItem('token', tokens.accessToken);
        console.log('🔑 Access token stored and set in API service');
        
        // Verify token was set
        const verifyToken = apiService.getToken();
        console.log('🔍 Token verification after login:', { 
          set: !!verifyToken, 
          length: verifyToken?.length || 0 
        });
      } else {
        console.error('❌ No access token in login response');
      }
      
      if (tokens?.refreshToken) {
        apiService.setRefreshToken(tokens.refreshToken);
        await AsyncStorage.setItem('refreshToken', tokens.refreshToken);
        console.log('🔄 Refresh token stored');
      } else {
        console.error('❌ No refresh token in login response');
      }
      
      // Store auth state
      await AsyncStorage.setItem('user', JSON.stringify(user));
      
      // Create a default site from the user's organization
      const site = {
        id: user.organization?.id || 'default',
        name: user.organization?.name || 'Default Site',
        address: user.organization?.address || '',
      };
      
      await AsyncStorage.setItem('currentSite', JSON.stringify(site));
      
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, site } });
    } catch (error) {
      console.error('Login error:', error);
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message });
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
