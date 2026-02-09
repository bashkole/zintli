/**
 * Navigation utility for services
 * Allows services to trigger navigation without direct router access
 */

import { useRouter } from 'expo-router';
import { useCallback } from 'react';

interface RouterLike {
  canGoBack(): boolean;
  back(): void;
  replace(href: string): void;
}

/**
 * Safe go-back: if router can go back, go back; otherwise replace to tabs.
 * Use when you have a router instance (e.g. from useRouter()) and need to go back from a header button.
 */
export function safeGoBack(router: RouterLike): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)');
  }
}

class NavigationEmitter {
  private static instance: NavigationEmitter;
  private listeners: Set<() => void> = new Set();
  private isRedirecting: boolean = false;

  static getInstance(): NavigationEmitter {
    if (!NavigationEmitter.instance) {
      NavigationEmitter.instance = new NavigationEmitter();
    }
    return NavigationEmitter.instance;
  }

  /**
   * Check if redirect is in progress
   */
  isRedirectingToLogin(): boolean {
    return this.isRedirecting;
  }

  /**
   * Emit event to redirect to login
   */
  redirectToLogin() {
    // Prevent multiple redirect attempts
    if (this.isRedirecting) {
      console.log('🚪 Redirect already in progress, skipping...');
      return;
    }

    this.isRedirecting = true;
    console.log('🚪 Emitting redirect to login event');
    
    this.listeners.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('❌ Error in navigation callback:', error);
      }
    });

    // Reset flag after a delay to allow navigation to complete
    setTimeout(() => {
      this.isRedirecting = false;
    }, 2000);
  }

  /**
   * Subscribe to redirect events
   */
  onRedirectToLogin(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}

export const navigationEmitter = NavigationEmitter.getInstance();

/**
 * Custom hook for safe navigation
 * Provides a safe goBack function that checks if there's a screen to go back to
 */
export function useSafeRouter() {
  const router = useRouter();

  const safeGoBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      // If there's no screen to go back to, navigate to a default screen
      // This prevents the GO_BACK error
      router.replace('/(tabs)');
    }
  }, [router]);

  return {
    ...router,
    back: safeGoBack,
    goBack: safeGoBack,
  };
}
