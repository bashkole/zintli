import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';

export default function IndexScreen() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkExistingToken();
  }, []);

  const checkExistingToken = async () => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('token') || await AsyncStorage.default.getItem('access_token');
      const expires = await AsyncStorage.default.getItem('token_expires');
      const authVersion = await AsyncStorage.default.getItem('auth_version');

      if (authVersion && authVersion !== 'v2_token_auth') {
        await AsyncStorage.default.clear();
        setChecking(false);
        router.replace('/(auth)/login');
        return;
      }

      if (!authVersion && token) {
        await AsyncStorage.default.setItem('auth_version', 'v2_token_auth');
      }

      if (token) {
        if (expires) {
          const expiryDate = new Date(expires);
          const now = new Date();
          if (expiryDate <= now) {
            await AsyncStorage.default.multiRemove(['token', 'access_token', 'refreshToken', 'refresh_token', 'user', 'currentSite', 'token_expires', 'auth_version']);
            setChecking(false);
            router.replace('/(auth)/login');
            return;
          }
        }

        const apiService = await import('../src/services/api');
        apiService.default.setToken(token);

        if (await AsyncStorage.default.getItem('access_token') && !await AsyncStorage.default.getItem('token')) {
          await AsyncStorage.default.setItem('token', token);
          const refreshToken = await AsyncStorage.default.getItem('refresh_token');
          if (refreshToken) {
            await AsyncStorage.default.setItem('refreshToken', refreshToken);
          }
        }

        router.replace('/(tabs)');
        return;
      }
    } catch (error) {
      console.error('Error checking token:', error);
    } finally {
      setChecking(false);
    }
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: COLORS.textSecondary,
  },
});

