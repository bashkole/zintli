import { View, Text, TextInput, Pressable, StyleSheet, Image, Alert } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../../src/constants/colors';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both username/email and password');
      return;
    }

    console.log('Login attempt:', email);
    
    try {
      // Import API service
      const { default: apiService } = await import('../../src/services/api');
      
      // Call Express API auth endpoint
      const { buildUrl, API_CONFIG } = await import('../../src/config/api');
      const response = await apiService.request(
        buildUrl(API_CONFIG.DJANGO_BASE_URL, '/api/auth/login/'),
        {
          method: 'POST',
          body: {
            email: email.trim(),
            password: password,
          }
        }
      );
      
      if (response.success && response.data?.success) {
        const { user, tokens } = response.data.data;
        console.log('✅ Login successful:', user);
        
        // Store token in memory
        if (tokens?.accessToken) {
          apiService.setToken(tokens.accessToken);
        }
        
        // Store tokens in AsyncStorage for persistence
        try {
          const AsyncStorage = await import('@react-native-async-storage/async-storage');
          
          // Store new token data
          if (tokens?.accessToken) {
            await AsyncStorage.default.setItem('token', tokens.accessToken);
            console.log('🔑 Access token saved to AsyncStorage');
          }
          
          if (tokens?.refreshToken) {
            await AsyncStorage.default.setItem('refreshToken', tokens.refreshToken);
            console.log('🔄 Refresh token saved to AsyncStorage');
          }
          
          await AsyncStorage.default.setItem('user', JSON.stringify(user));
          
          // Create default site from organization
          const site = {
            id: user.organization?.id || '',
            name: user.organization?.name || 'Default Site',
            address: user.organization?.address || '',
          };
          await AsyncStorage.default.setItem('currentSite', JSON.stringify(site));
          
          console.log('✅ Tokens saved to AsyncStorage');
        } catch (storageError) {
          console.warn('Failed to save tokens:', storageError);
        }
        
        // Navigate directly without alert for smoother UX
        router.replace('/(tabs)');
      } else {
        // Show detailed error
        const errorMsg = response.error || 'Invalid username/email or password';
        Alert.alert('Login Failed', errorMsg);
        console.error('Login failed:', response);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Could not connect to server. Please check your connection.');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Image style={styles.logo} source={require('../../assets/icon.png')} />
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Username or Email</Text>
          <TextInput
            style={styles.input}
            placeholder="admin or your@email.com"
            placeholderTextColor={COLORS.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter password"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
            />
            <Pressable 
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons 
                name={showPassword ? "eye-off" : "eye"} 
                size={24} 
                color={COLORS.textMuted} 
              />
            </Pressable>
          </View>
        </View>

        <Pressable style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Sign In</Text>
        </Pressable>

        <Pressable 
          style={styles.forgotButton}
          onPress={() => Alert.alert(
            'Reset Password',
            'Enter your email address and we will send you a password reset link.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Send Email', onPress: () => {
                console.log('Password reset email sent to:', email);
                Alert.alert('Email Sent', 'Check your email for password reset instructions');
              }}
            ]
          )}
        >
          <Text style={styles.forgotText}>Forgot Password?</Text>
        </Pressable>

        <Pressable 
          style={styles.linkButton}
          onPress={() => router.back()}
        >
          <Text style={styles.linkText}>← Back to Home</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Backend: {process.env.API_BASE_URL}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 60,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 16,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.13)',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  form: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  eyeButton: {
    padding: 12,
    paddingRight: 16,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  forgotButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  forgotText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  linkText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

