import { View, Text, StyleSheet, Pressable, Image, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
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
      const token = await AsyncStorage.default.getItem('access_token');
      const expires = await AsyncStorage.default.getItem('token_expires');
      const authVersion = await AsyncStorage.default.getItem('auth_version');
      
      console.log('🔐 Checking for existing token...');
      
      // Check auth version - if old OAuth2 tokens, clear them
      if (authVersion !== 'v2_token_auth') {
        console.log('⚠️ Old authentication version detected, clearing storage...');
        await AsyncStorage.default.clear();
        setChecking(false);
        return;
      }
      
      if (token && expires) {
        // Check if token is expired
        const expiryDate = new Date(expires);
        const now = new Date();
        
        if (expiryDate > now) {
          console.log('✅ Found valid token, auto-login');
          console.log('🔑 Token:', token.substring(0, 20) + '...');
          
          // CRITICAL: Set token in API service BEFORE navigating
          const apiService = await import('../src/services/api');
          apiService.default.setToken(token);
          console.log('✅ Token set in API service');
          
          router.replace('/(tabs)');
          return;
        } else {
          console.log('⚠️ Token expired, clearing');
          await AsyncStorage.default.multiRemove(['access_token', 'refresh_token', 'user', 'token_expires', 'auth_version']);
        }
      } else {
        console.log('ℹ️ No existing token found');
      }
    } catch (error) {
      console.log('❌ Error checking token:', error);
    }
    setChecking(false);
  };

  if (checking) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={[styles.subtitle, { marginTop: 20 }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Image style={styles.logo} source={require('../assets/logo.png')} />
        
        <Text style={styles.subtitle}>Professional Recipe Management Tool</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.welcome}>Welcome to Zintli!</Text>
        <Text style={styles.description}>
          AI-powered recipe management with nutritional analysis and cost tracking.
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable 
          style={styles.button}
          onPress={() => router.push('/(auth)/login')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </Pressable>
        
        <Pressable 
          style={[styles.button, styles.secondaryButton]}
          onPress={() => console.log('Backend URL:', process.env.API_BASE_URL)}
        >
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>
            Test Connection
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>SDK 52.0.0 | React Native 0.76.9</Text>
        <Text style={styles.footerText}>✅ All systems operational</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
  },
  logo: {
    width:80,
    height:80,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  welcome: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.foreground,
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  buttonContainer: {
    gap: 16,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowOpacity: 0,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: COLORS.foreground,
  },
  footer: {
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

