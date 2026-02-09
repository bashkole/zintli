import { Stack, useRouter } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../src/stores/auth';
import { StatusBar } from 'expo-status-bar';
import { OfflineProvider } from '../src/contexts/OfflineContext';
import { useEffect } from 'react';
import { navigationEmitter } from '../src/utils/navigation';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { RootErrorBoundary } from '../src/components/RootErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    },
  },
});

function NavigationHandler() {
  const router = useRouter();

  useEffect(() => {
    // Listen for redirect to login events from services
    const unsubscribe = navigationEmitter.onRedirectToLogin(() => {
      console.log('🚪 Redirecting to login page...');
      router.replace('/(auth)/login');
    });

    return () => {
      unsubscribe();
    };
  }, [router]);

  return null;
}

export default function RootLayout() {
  // Hide splash again when layout mounts (backup if entry-point hide ran before native was ready)
  SplashScreen.hideAsync().catch(() => {});

  return (
    <RootErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <OfflineProvider>
            <AuthProvider>
              <NavigationHandler />
              <Stack
                screenOptions={{
                  headerShown: false,
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              </Stack>
              <StatusBar style="auto" />
            </AuthProvider>
          </OfflineProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </RootErrorBoundary>
  );
}
