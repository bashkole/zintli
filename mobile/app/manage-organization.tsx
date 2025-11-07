import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';

export default function ManageOrganizationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orgId = params.id as string; // UUID string, not number
  const orgName = params.name as string;
  
  const [users, setUsers] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);

  useEffect(() => {
    // Validate params before loading
    if (!params.id || !orgId || orgId.trim() === '') {
      Alert.alert('Error', 'Invalid organization ID', [
        { text: 'OK', onPress: () => router.back() }
      ]);
      return;
    }
    
    if (!orgName) {
      Alert.alert('Error', 'Organization name not provided', [
        { text: 'OK', onPress: () => router.back() }
      ]);
      return;
    }
    
    loadData();
  }, []);

  const loadData = async () => {
    // Load users for this organization
    const allUsers = await backendService.getUsers();
    const orgUsers = allUsers.filter(u => u.organization_id === orgId || u.organizationId === orgId);
    setUsers(orgUsers);
    
    // Recipes will be loaded when backend is connected
    setRecipes([]);
  };

  const handleDeleteUser = (user: any) => {
    confirmDelete({
      title: 'Delete User',
      message: `Remove ${user.name} from ${orgName}?`,
      itemName: user.name,
      consequences: 'This user will lose access to this organization.',
      onConfirm: async () => {
        await backendService.deleteUser(user.id);
        console.log('✅ User removed from organization');
        Alert.alert('Success', `User ${user.name} has been removed`);
        loadData();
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
        <Text style={styles.headerTitle}>{orgName}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Organization Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="business" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Organization</Text>
              <Text style={styles.infoValue}>{orgName}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="people" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Team Members</Text>
              <Text style={styles.infoValue}>{users.length} users</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="restaurant" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Recipes</Text>
              <Text style={styles.infoValue}>{recipes.length} recipes</Text>
            </View>
          </View>
        </View>

        {/* Users Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Team Members</Text>
          
          {users.length > 0 ? (
            users.map((user) => (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.userIcon}>
                  <Ionicons name="person" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.name}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  <Text style={styles.userRole}>{user.role?.name || user.role || 'User'}</Text>
                </View>
                <Pressable 
                  style={styles.deleteButton}
                  onPress={() => handleDeleteUser(user)}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                </Pressable>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No team members yet</Text>
              <Text style={styles.emptySubtext}>Add users to this organization</Text>
            </View>
          )}
        </View>

        {/* Recipes Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recipes</Text>
          
          {recipes.length > 0 ? (
            recipes.map((recipe) => (
              <View key={recipe.id} style={styles.recipeCard}>
                <Text style={styles.recipeName}>{recipe.name}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No recipes yet</Text>
              <Text style={styles.emptySubtext}>Create recipes for this organization</Text>
            </View>
          )}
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
    padding: 16,
  },
  infoCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 12,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  userIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userRole: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  deleteButton: {
    padding: 8,
  },
  recipeCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recipeName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});

