import { useRouter } from 'expo-router';
import { useCallback } from 'react';

/**
 * Custom hook for safe navigation
 * Provides a safe goBack function that checks if there's a screen to go back to
 * This prevents the "GO_BACK action was not handled" error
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
