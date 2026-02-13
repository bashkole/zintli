import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Switch } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useColorScheme } from 'react-native';
import COLORS from '../../src/constants/colors';
import { API_ENDPOINTS } from '../../src/config/api';

export default function SettingsScreen() {
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemColorScheme === 'dark');

  useEffect(() => {
    loadDarkModeSetting();
  }, []);

  const loadDarkModeSetting = async () => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const saved = await AsyncStorage.default.getItem('dark_mode');
      if (saved !== null) {
        setIsDarkMode(saved === 'true');
      }
    } catch (error) {
      console.error('Failed to load dark mode setting:', error);
    }
  };

  const toggleDarkMode = async () => {
    const newValue = !isDarkMode;
    setIsDarkMode(newValue);
    
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.default.setItem('dark_mode', String(newValue));
      console.log('✅ Dark mode:', newValue ? 'enabled' : 'disabled');
      Alert.alert(
        'Dark Mode',
        `Dark mode ${newValue ? 'enabled' : 'disabled'}. Restart app to apply changes.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Failed to save dark mode setting:', error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Organization Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Organization</Text>
          
          <Pressable style={styles.settingItem} onPress={() => router.push('/(auth)/organizations')}>
            <View style={styles.settingLeft}>
              <Ionicons name="business" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Manage Organizations</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <Pressable style={styles.settingItem} onPress={() => router.push('/(auth)/users')}>
            <View style={styles.settingLeft}>
              <Ionicons name="people" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Manage Users</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <Pressable 
            style={styles.settingItem}
            onPress={() => router.push('/(auth)/sites')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="location" size={24} color={COLORS.accent} />
              <Text style={styles.settingText}>Sites & Locations</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <Pressable 
            style={styles.settingItem}
            onPress={() => router.push('/organization-settings')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="settings" size={24} color={COLORS.accent} />
              <Text style={styles.settingText}>Organization Settings</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>
        </View>

        {/* Account Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <Pressable 
            style={styles.settingItem}
            onPress={() => router.push('/profile')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="person" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Profile</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <Pressable 
            style={styles.settingItem}
            onPress={() => Alert.alert('Notifications', 'Configure your notification preferences')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="notifications" size={24} color={COLORS.accent} />
              <Text style={styles.settingText}>Notifications</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="moon" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Dark Mode</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={isDarkMode ? COLORS.background : COLORS.backgroundLight}
            />
          </View>

          <Pressable 
            style={styles.settingItem}
            onPress={() => Alert.alert('Language', 'Select your preferred language')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="language" size={24} color={COLORS.accent} />
              <Text style={styles.settingText}>Language</Text>
            </View>
            <Text style={styles.settingValue}>English</Text>
          </Pressable>

          <Pressable 
            style={styles.settingItem}
            onPress={() => Alert.alert('Offline Mode', 'Toggle offline data sync (currently: Enabled)')}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="cloud-download" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Offline Mode</Text>
            </View>
            <Text style={styles.settingValue}>Enabled</Text>
          </Pressable>
        </View>

        {/* Tax Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tax Management</Text>
          
          <Pressable style={styles.settingItem} onPress={() => router.push('/region-tax-management')}>
            <View style={styles.settingLeft}>
              <Ionicons name="calculator" size={24} color={COLORS.primary} />
              <Text style={styles.settingText}>Region Tax Settings</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <View style={styles.infoCard}>
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>How Tax Rates Work</Text>
              <Text style={styles.infoText}>
                Configure tax rates by country and region. Sites automatically inherit rates from their location.
              </Text>
              <Text style={styles.infoText} style={{ marginTop: 8, fontWeight: '600' }}>
                • National Tax: One set of rates for entire country
              </Text>
              <Text style={styles.infoText}>
                • Regional Tax: Different rates per state/province (US, Canada)
              </Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="information-circle" size={24} color={COLORS.textMuted} />
              <Text style={styles.settingText}>Version</Text>
            </View>
            <Text style={styles.settingValue}>1.0.0 (SDK 52)</Text>
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="server" size={24} color={COLORS.textMuted} />
              <Text style={styles.settingText}>Backend</Text>
            </View>
            <Text style={styles.settingValue}>Connected</Text>
          </View>
        </View>

        {/* Logout */}
        <Pressable 
          style={styles.logoutButton}
          onPress={() => Alert.alert(
            'Logout', 
            'Are you sure you want to logout?',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Logout', 
                style: 'destructive', 
                onPress: async () => {
                  try {
                    console.log('🚪 Starting logout...');
                    
                    // Import AsyncStorage
                    const AsyncStorage = await import('@react-native-async-storage/async-storage');
                    
                    // Call backend logout endpoint (fire-and-forget; clear local state regardless)
                    try {
                      const apiService = await import('../../src/services/api');
                      let refreshToken = apiService.default.getRefreshToken();
                      if (!refreshToken) {
                        refreshToken = await AsyncStorage.default.getItem('refreshToken') 
                          || await AsyncStorage.default.getItem('refresh_token');
                      }
                      console.log('📞 Calling logout API...');
                      const response = await apiService.default.apiRequest(API_ENDPOINTS.AUTH.LOGOUT, {
                        method: 'POST',
                        body: refreshToken ? { refreshToken } : {},
                        retries: 0,
                        skipRedirectOn401: true,
                      });
                      console.log('✅ Logout API called:', response);
                    } catch (apiError) {
                      console.warn('⚠️ Logout API failed (non-critical):', apiError);
                    }
                    
                    // Clear ALL AsyncStorage data
                    console.log('📦 Clearing all storage...');
                    await AsyncStorage.default.clear();
                    
                    // Clear API token
                    const apiService = await import('../../src/services/api');
                    apiService.default.clearToken();
                    apiService.default.clearCache();
                    
                    console.log('✅ All data cleared');
                    console.log('🔄 Navigating to login screen...');
                    
                    // Navigate to login screen (not index, which shows welcome)
                    router.replace('/(auth)/login');
                    
                    console.log('✅ Logout complete');
                  } catch (error) {
                    console.error('❌ Logout error:', error);
                    Alert.alert('Error', 'Failed to logout. Please restart the app.');
                  }
                }
              }
            ]
          )}
        >
          <Ionicons name="log-out" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 24,
  },
  section: {
    gap: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 2,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  settingText: {
    fontSize: 16,
    color: COLORS.foreground,
  },
  settingValue: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.primary + '10',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    marginTop: 8,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 19,
    marginBottom: 4,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error,
    marginTop: 12,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.error,
  },
});

