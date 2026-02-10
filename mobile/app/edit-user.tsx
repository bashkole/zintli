import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';

export default function EditUserScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const rawUserId = params.id as string;
  const userId = (rawUserId?.trim?.() ?? String(rawUserId)) as string | number;
  const userIdStr = String(userId);
  
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState('');
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string | number | null>(null);
  const [loading, setLoading] = useState(true);

  const roles = ['chef', 'manager', 'admin', 'sous_chef', 'line_cook', 'prep_cook', 'viewer'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
    const allUsers = await backendService.getUsers();
      const user = allUsers.find((u) => String(u.id) === userIdStr);
    
    if (user) {
        const firstName =
          user.raw?.firstName ||
          user.raw?.first_name ||
          user.name?.split(' ')[0] ||
          '';
        const lastName =
          user.raw?.lastName ||
          user.raw?.last_name ||
          user.name?.split(' ').slice(1).join(' ') ||
          '';

        const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
        setUserName(fullName || user.name || '');
      setUserEmail(user.email);
      setUserRole(user.role?.name || user.role || 'User');
        setSelectedOrgId(user.organization_id || user.raw?.organization_id || user.raw?.organizationId || null);
      } else {
        console.warn('⚠️ User not found for editing:', userIdStr);
    }
    
    const orgs = await backendService.getOrganizations();
    setOrganizations(orgs);
    } catch (error) {
      console.error('❌ Failed to load user data for editing:', error);
      Alert.alert('Error', 'Unable to load user details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!userName.trim() || !userEmail.trim() || !userRole || !selectedOrgId) {
      Alert.alert('Validation Error', 'All fields are required');
      return;
    }

    try {
      if (userIdStr === undefined || userIdStr === null || userIdStr.trim?.() === '') {
        Alert.alert('Error', 'Invalid user ID');
        return;
      }

      await backendService.updateUser(userIdStr, {
        name: userName,
        email: userEmail,
        role: userRole,
        organization_id: selectedOrgId,
      });
      
      Alert.alert('Success', 'User updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update user');
    }
  };

  const handleDelete = () => {
    confirmDelete({
      title: 'Delete User',
      message: `Are you sure you want to delete ${userName}?`,
      itemName: userName,
      consequences: 'All data associated with this user will be removed.',
      onConfirm: async () => {
        await backendService.deleteUser(userIdStr);
        console.log('✅ User deleted');
        Alert.alert('Success', 'User deleted', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit User</Text>
        <Pressable onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={COLORS.error} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          {loading && (
            <View style={styles.warningBox}>
              <Ionicons name="time-outline" size={20} color={COLORS.textMuted} />
              <Text style={styles.warningText}>Loading user details…</Text>
            </View>
          )}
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
            <Text style={styles.label}>Email *</Text>
            <TextInput
              style={styles.input}
              placeholder="user@email.com"
              placeholderTextColor={COLORS.textMuted}
              value={userEmail}
              onChangeText={setUserEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Organization *</Text>
            <View style={styles.orgSelector}>
              {organizations.map((org) => (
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
            <Text style={styles.label}>Role *</Text>
            <View style={styles.roleGrid}>
              {roles.map((role) => (
                <Pressable
                  key={role}
                  style={[
                    styles.roleButton,
                    userRole === role && styles.roleButtonActive
                  ]}
                  onPress={() => setUserRole(role)}
                >
                  <Text style={[
                    styles.roleText,
                    userRole === role && styles.roleTextActive
                  ]}>
                    {role.replace('_', ' ')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <Pressable style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </Pressable>
            
            <Pressable style={styles.cancelButton} onPress={() => router.back()}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 16,
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.foreground,
  },
  orgSelector: {
    gap: 8,
  },
  orgOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orgOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  orgOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  orgOptionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
  },
  roleTextActive: {
    color: COLORS.background,
  },
  buttonContainer: {
    gap: 12,
    marginTop: 20,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    color: COLORS.foreground,
    fontSize: 18,
    fontWeight: '600',
  },
});

