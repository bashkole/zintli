import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import React from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { safeGoBack } from '../../src/utils/navigation';
import { navigationEmitter } from '../../src/utils/navigation';

export default function UsersScreen() {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState('chef');
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load organizations when component mounts
  useEffect(() => {
    loadOrganizations();
    loadUsers();
  }, []);

  // Reload when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadOrganizations();
      loadUsers();
    }, [])
  );

  const loadOrganizations = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping organization load');
      return;
    }

    try {
      const orgs = await backendService.getOrganizations();
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        return;
      }
      
      console.log('📋 Loaded organizations for users:', orgs?.length || 0, orgs);
      // Ensure orgs is always an array
      const orgArray = Array.isArray(orgs) ? orgs : [];
      setOrganizations(orgArray);
      if (orgArray.length > 0 && !selectedOrgId) {
        setSelectedOrgId(orgArray[0].id!);
      }
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping organization load');
        return; // Stop execution, redirect is in progress
      }
      
      console.error('Error loading organizations:', error);
      setOrganizations([]); // Set empty array on error
    }
  };

  const loadUsers = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping user load');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const allUsers = await backendService.getUsers();
      
      // If redirect started during the API call, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        setLoading(false);
        return;
      }
      
      console.log('👥 Loaded users:', allUsers?.length || 0, allUsers);
      // Ensure users is always an array
      setUsers(Array.isArray(allUsers) ? allUsers : []);
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping user load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('Error loading users:', error);
      setUsers([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadOrganizations(), loadUsers()]);
    setRefreshing(false);
  };

  const handleCreateUser = async () => {
    if (!userName.trim() || !userEmail.trim() || !userRole || !selectedOrgId) {
      Alert.alert('Validation Error', 'All fields are required including organization');
      return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }
    
    console.log('Creating user:', userName, userEmail, userRole, selectedOrgId);
    
    try {
      const result = await backendService.createUser(userName, userEmail, userRole, selectedOrgId);
      
      console.log('✅ User created successfully:', result);
      const org = organizations.find(o => o.id === selectedOrgId);
      
      const tempPassword = (result as any).temp_password;
      const message = tempPassword 
        ? `User "${userName}" has been created\n\nRole: ${userRole}\nOrganization: ${org?.name || 'Unknown'}\n\n🔑 Temporary Password: ${tempPassword}\n\n⚠️ Please share this password with the user. They should change it after first login.`
        : `User "${userName}" has been created\n\nRole: ${userRole}\nOrganization: ${org?.name || 'Unknown'}`;
      
      Alert.alert(
        'Success!', 
        message,
        [{ text: 'OK', onPress: () => {
          setShowForm(false);
          setUserName('');
          setUserEmail('');
          setUserRole('');
          loadUsers();
        }}]
      );
    } catch (error: any) {
      console.log('❌ Failed to create user:', error);
      Alert.alert('Error', error.message || 'Failed to create user. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(router)}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Users</Text>
        <Pressable style={styles.addButton} onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? "close" : "add"} size={24} color={COLORS.background} />
        </Pressable>
      </View>

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {showForm && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Add New User</Text>
            
            {(organizations || []).length === 0 && (
              <View style={styles.warningBox}>
                <Ionicons name="warning" size={20} color={COLORS.accent} />
                <Text style={styles.warningText}>
                  You must create an organization first before adding users
                </Text>
                <Pressable 
                  style={styles.warningButton}
                  onPress={() => router.push('/(auth)/organizations')}
                >
                  <Text style={styles.warningButtonText}>Create Organization</Text>
                </Pressable>
              </View>
            )}
            
            {(organizations || []).length > 0 && (
              <>
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Organization *</Text>
                  <View style={styles.orgSelector}>
                    {(organizations || []).map((org) => (
                      <Pressable
                        key={org.id}
                        style={[
                          styles.orgOption,
                          selectedOrgId === org.id && styles.orgOptionActive
                        ]}
                        onPress={() => setSelectedOrgId(org.id!)}
                      >
                        <Ionicons 
                          name={selectedOrgId === org.id ? "radio-button-on" : "radio-button-off"} 
                          size={20} 
                          color={selectedOrgId === org.id ? COLORS.primary : COLORS.textMuted} 
                        />
                        <Text style={[
                          styles.orgOptionText,
                          selectedOrgId === org.id && styles.orgOptionTextActive
                        ]}>
                          {org.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Full Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="John Doe"
                    placeholderTextColor={COLORS.textMuted}
                    value={userName}
                    onChangeText={setUserName}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Email * (must be unique)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="john@example.com"
                    placeholderTextColor={COLORS.textMuted}
                    value={userEmail}
                    onChangeText={setUserEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </>
            )}

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Role</Text>
              <View style={styles.roleButtons}>
                <Pressable 
                  style={[styles.roleButton, userRole === 'chef' && styles.roleButtonActive]}
                  onPress={() => setUserRole('chef')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'chef' && styles.roleButtonTextActive]}>
                    Chef
                  </Text>
                </Pressable>
                <Pressable 
                  style={[styles.roleButton, userRole === 'manager' && styles.roleButtonActive]}
                  onPress={() => setUserRole('manager')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'manager' && styles.roleButtonTextActive]}>
                    Manager
                  </Text>
                </Pressable>
                <Pressable 
                  style={[styles.roleButton, userRole === 'admin' && styles.roleButtonActive]}
                  onPress={() => setUserRole('admin')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'admin' && styles.roleButtonTextActive]}>
                    Admin
                  </Text>
                </Pressable>
              </View>
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Additional Roles</Text>
              <View style={styles.roleButtons}>
                <Pressable 
                  style={[styles.roleButton, userRole === 'sous_chef' && styles.roleButtonActive]}
                  onPress={() => setUserRole('sous_chef')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'sous_chef' && styles.roleButtonTextActive]}>
                    Sous Chef
                  </Text>
                </Pressable>
                <Pressable 
                  style={[styles.roleButton, userRole === 'line_cook' && styles.roleButtonActive]}
                  onPress={() => setUserRole('line_cook')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'line_cook' && styles.roleButtonTextActive]}>
                    Line Cook
                  </Text>
                </Pressable>
              </View>
              <View style={styles.roleButtons}>
                <Pressable 
                  style={[styles.roleButton, userRole === 'prep_cook' && styles.roleButtonActive]}
                  onPress={() => setUserRole('prep_cook')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'prep_cook' && styles.roleButtonTextActive]}>
                    Prep Cook
                  </Text>
                </Pressable>
                <Pressable 
                  style={[styles.roleButton, userRole === 'viewer' && styles.roleButtonActive]}
                  onPress={() => setUserRole('viewer')}
                >
                  <Text style={[styles.roleButtonText, userRole === 'viewer' && styles.roleButtonTextActive]}>
                    Viewer
                  </Text>
                </Pressable>
              </View>
            </View>

            <Pressable style={styles.createButton} onPress={handleCreateUser}>
              <Text style={styles.createButtonText}>Create User</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.sectionTitle}>Team Members ({users.length})</Text>

        {/* User Cards */}
        {loading ? (
          <View style={{ gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} height={70} />
            ))}
          </View>
        ) : users.length > 0 ? (
          users.map((user) => (
            <Pressable 
              key={user.id}
              style={styles.userCard}
              onPress={() => router.push({
                pathname: '/edit-user',
                params: { id: user.id }
              })}
            >
              <View style={styles.userIcon}>
                <Ionicons name="person" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.userDetails}>
                <Text style={styles.userCardName}>{user.name}</Text>
                <Text style={styles.userCardEmail}>{user.email}</Text>
                <Text style={styles.userCardRole}>{user.role?.name || user.role || 'User'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No team members yet</Text>
            <Text style={styles.emptySubtext}>
              Create users to manage your organization
            </Text>
          </View>
        )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 16,
  },
  formCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
    gap: 16,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 8,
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
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  roleButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  roleButton: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  roleButtonTextActive: {
    color: COLORS.background,
  },
  warningBox: {
    backgroundColor: COLORS.accent + '20',
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 14,
    color: COLORS.foreground,
    textAlign: 'center',
  },
  warningButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  warningButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  orgSelector: {
    gap: 8,
  },
  orgOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orgOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  orgOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  orgOptionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 8,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  userIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDetails: {
    flex: 1,
    gap: 2,
  },
  userCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  userCardEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  userCardRole: {
    fontSize: 12,
    color: COLORS.textMuted,
    textTransform: 'capitalize',
  },
  userAvatar: {
    width: 48,
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  roleBadge: {
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.background,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});

