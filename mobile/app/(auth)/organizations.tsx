import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, RefreshControl } from 'react-native';
import { useState, useEffect } from 'react';
import React from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import COLORS from '../../src/constants/colors';
import backendService, { AuthenticationError } from '../../src/services/backend-api';
import { safeGoBack } from '../../src/utils/navigation';
import { navigationEmitter } from '../../src/utils/navigation';
import { useAuth } from '../../src/stores/auth';

export default function OrganizationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isSuperUser =
    (user as any)?.isSuperUser === true ||
    (typeof (user as any)?.email === 'string' &&
      (user as any).email.toLowerCase().trim() === 'admin@zintli.app');
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('Restaurant');
  const [refreshing, setRefreshing] = useState(false);

  const orgTypes = ['Restaurant', 'Catering', 'Home', 'Cloud Kitchen', 'Fine Dining', 'Other'];

  const loadOrganizations = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping organization load');
      return;
    }

    try {
      console.log('🔄 Loading organizations and related aggregates...');

      const [
        orgsResult,
        usersResult,
        sitesResult,
        suppliersResult,
        shoppingListsResult,
      ] = await Promise.allSettled([
        backendService.getOrganizations(),
        backendService.getUsers(),
        backendService.getSites(),
        backendService.getSuppliers(),
        backendService.getShoppingLists(),
      ]);

      // If redirect started during the API calls, stop processing
      if (navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Redirect started during load, stopping');
        return;
      }

      const rawOrganizations =
        orgsResult.status === 'fulfilled' && Array.isArray(orgsResult.value)
          ? orgsResult.value
          : [];

      if (orgsResult.status === 'rejected') {
        console.error('❌ Failed to load organizations:', orgsResult.reason);
      }

      const rawUsers =
        usersResult.status === 'fulfilled' && Array.isArray(usersResult.value)
          ? usersResult.value
          : [];
      if (usersResult.status === 'rejected') {
        console.error('❌ Failed to load users for organization cards:', usersResult.reason);
      }

      const rawSites =
        sitesResult.status === 'fulfilled' && Array.isArray(sitesResult.value)
          ? sitesResult.value
          : [];
      if (sitesResult.status === 'rejected') {
        console.error('❌ Failed to load sites for organization cards:', sitesResult.reason);
      }

      const rawSuppliers =
        suppliersResult.status === 'fulfilled' && Array.isArray(suppliersResult.value)
          ? suppliersResult.value
          : [];
      if (suppliersResult.status === 'rejected') {
        console.error('❌ Failed to load suppliers for organization cards:', suppliersResult.reason);
      }

      const rawShoppingLists =
        shoppingListsResult.status === 'fulfilled' && Array.isArray(shoppingListsResult.value)
          ? shoppingListsResult.value
          : [];
      if (shoppingListsResult.status === 'rejected') {
        console.error('❌ Failed to load shopping lists for organization cards:', shoppingListsResult.reason);
      }

      const getOrgIdentifier = (entry: any): string | null => {
        if (entry === null || entry === undefined) {
          return null;
        }

        if (typeof entry === 'string' || typeof entry === 'number') {
          const str = String(entry).trim();
          return str.length > 0 ? str : null;
        }

        if (Array.isArray(entry)) {
          for (const item of entry) {
            const nested = getOrgIdentifier(item);
            if (nested) {
              return nested;
            }
          }
          return null;
        }

        if (typeof entry === 'object') {
          const possibleOrgKeys = [
            'organization',
            'organization_id',
            'organizationId',
            'org_id',
            'orgId',
            'organisation',
            'organisation_id',
            'organisationId',
            'space_id',
            'spaceId',
          ];

          for (const key of possibleOrgKeys) {
            if (entry[key] !== undefined) {
              const nested = getOrgIdentifier(entry[key]);
              if (nested) {
                return nested;
              }
            }
          }

          const nestedKeys = [
            'site',
            'location',
            'meta',
            'details',
            'profile',
            'data',
            'store',
            'supplier',
            'parent',
            'parentOrganization',
            'header',
            'attributes',
          ];

          for (const key of nestedKeys) {
            if (entry[key] !== undefined) {
              const nested = getOrgIdentifier(entry[key]);
              if (nested) {
                return nested;
              }
            }
          }
        }

        return null;
      };

      const buildCountMap = (items: any[]): Map<string, number> => {
        const map = new Map<string, number>();
        if (!Array.isArray(items)) {
          return map;
        }
        items.forEach((item) => {
          const orgId = getOrgIdentifier(item);
          if (!orgId) {
            return;
          }
          map.set(orgId, (map.get(orgId) ?? 0) + 1);
        });
        return map;
      };

      const usersCountMap = buildCountMap(rawUsers);
      const sitesCountMap = buildCountMap(rawSites);
      const suppliersCountMap = buildCountMap(rawSuppliers);
      const shoppingListsCountMap = buildCountMap(rawShoppingLists);

      const parseCount = (value: any): number | null => {
        if (typeof value === 'number' && Number.isFinite(value)) {
          return value;
        }
        if (typeof value === 'string') {
          const parsed = Number(value);
          if (Number.isFinite(parsed)) {
            return parsed;
          }
        }
        return null;
      };

      const getFirstFiniteCount = (...candidates: any[]): number => {
        for (const candidate of candidates) {
          const parsed = parseCount(candidate);
          if (parsed !== null) {
            return parsed;
          }
        }
        return 0;
      };

      const normalizedOrgs = rawOrganizations
        .filter((org) => org && (org.id || org.organization_id || org.organizationId))
        .map((org) => {
          const orgId =
            getOrgIdentifier(org.id) ??
            getOrgIdentifier(org.organization_id) ??
            getOrgIdentifier(org.organizationId) ??
            getOrgIdentifier(org);

          const countData = (org && typeof org === 'object' && org._count) || {};
          const locationsArray =
            (Array.isArray(org?.locations) && org.locations) ||
            (Array.isArray(org?.sites) && org.sites) ||
            [];

          const sitesCount = getFirstFiniteCount(
            sitesCountMap.get(orgId || ''),
            org?.sites_count,
            org?.site_count,
            org?.locations_count,
            org?._count?.locations,
            org?._count?.sites,
            locationsArray.length
          );

          const usersCount = getFirstFiniteCount(
            org?.users_count,
            org?.user_count,
            countData.users,
            usersCountMap.get(orgId || '') ?? undefined
          );

          const recipesCount = getFirstFiniteCount(
            org?.recipes_count,
            org?.recipe_count,
            countData.recipes
          );

          const suppliersCount = suppliersCountMap.get(orgId || '') ?? 0;
          const shoppingListsCount = shoppingListsCountMap.get(orgId || '') ?? 0;

          return {
            ...org,
            id: orgId ?? org.id,
            sites_count: sitesCount,
            users_count: usersCount,
            recipes_count: recipesCount,
            suppliers_count: suppliersCount,
            shopping_lists_count: shoppingListsCount,
          };
        });

      console.log('📋 Normalized organizations for cards:', normalizedOrgs.length);
      setOrganizations(normalizedOrgs);
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping organization load');
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Error loading organizations:', error);
      setOrganizations([]); // Set empty array on error
    }
  };

  const onRefresh = async () => {
    console.log('🔄 Pull-to-refresh triggered');
    setRefreshing(true);
    try {
      // Clear cache before refreshing
      const apiService = require('../../src/services/api').default;
      apiService.clearCache();
      console.log('🗑️ Cache cleared for refresh');
      await loadOrganizations();
    } catch (error) {
      console.error('❌ Error during refresh:', error);
    } finally {
      setRefreshing(false);
      console.log('✅ Refresh completed');
    }
  };

  useEffect(() => {
    loadOrganizations();
  }, []);

  // Reload when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadOrganizations();
    }, [])
  );

  const handleCreateOrg = async () => {
    if (!orgName.trim()) {
      Alert.alert('Validation Error', 'Organization name is required');
      return;
    }
    
    try {
      console.log('Creating organization:', { name: orgName, type: orgType });
      const result = await backendService.createOrganization(orgName, orgType);
      console.log('✅ Organization created successfully:', result);
      
      // Check if result is valid
      if (!result) {
        throw new Error('Organization creation returned null');
      }
      
      const createdName = result?.data?.organization?.name || result?.name || orgName;
      Alert.alert(
        'Success',
        `Organization "${createdName}" has been created`,
        [
          {
            text: 'OK',
            onPress: async () => {
              setIsCreating(false);
              setOrgName('');
              setOrgType('Restaurant');
              await loadOrganizations();
            },
            style: 'default',
          }
        ],
        { cancelable: false }
      );
    } catch (error: any) {
      console.error('❌ Failed to create organization:', error);
      Alert.alert('Error', error.message || 'Failed to create organization');
    }
  };

  const handleDeleteOrg = (org: any) => {
    Alert.alert(
      'Delete Organization',
      `Are you sure you want to delete "${org.name}"? This will delete all associated users and recipes.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.deleteOrganization(org.id);
              Alert.alert('Success', `Organization "${org.name}" has been deleted`);
              await loadOrganizations();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete organization');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(router)}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Organizations</Text>
        {isSuperUser && (
          <Pressable 
            style={styles.addButton} 
            onPress={() => setIsCreating(!isCreating)}
          >
            <Ionicons 
              name={isCreating ? "close" : "add"} 
              size={24} 
              color={COLORS.background} 
            />
          </Pressable>
        )}
        {!isSuperUser && <View style={{ width: 40 }} />}
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Create Form - super admin only */}
        {isCreating && isSuperUser && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Create Organization</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Organization Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="My Restaurant Group"
                placeholderTextColor={COLORS.textMuted}
                value={orgName}
                onChangeText={setOrgName}
                autoFocus
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Type *</Text>
              <View style={styles.typeGrid}>
                {orgTypes.map((type) => (
                  <Pressable
                    key={type}
                    style={[
                      styles.typeButton,
                      orgType === type && styles.typeButtonActive
                    ]}
                    onPress={() => setOrgType(type)}
                  >
                    <Text style={[
                      styles.typeText,
                      orgType === type && styles.typeTextActive
                    ]}>
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable style={styles.createButton} onPress={handleCreateOrg}>
              <Text style={styles.createButtonText}>Create Organization</Text>
            </Pressable>
          </View>
        )}

        {/* Organizations List */}
        {organizations.length > 0 ? (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Your Organizations ({organizations.length})</Text>
            {organizations.map((org) => (
              <View key={org.id} style={styles.orgCard}>
                <View style={styles.orgHeader}>
                  <View style={styles.orgIcon}>
                    <Ionicons name="business" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.orgInfo}>
                    <Text style={styles.orgName}>{org.name}</Text>
                    <Text style={styles.orgType}>{org.type}</Text>
                  </View>
                  <View style={styles.orgActions}>
                    <Pressable 
                      style={styles.editButton}
                      onPress={() => router.push({
                        pathname: '/organization-settings',
                        params: { orgId: String(org.id) }
                      })}
                    >
                      <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                    </Pressable>
                    <Pressable 
                      style={styles.deleteButton}
                      onPress={() => handleDeleteOrg(org)}
                    >
                      <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                    </Pressable>
                  </View>
                </View>
                
                <View style={styles.orgStats}>
                  <View style={styles.orgStat}>
                    <Text style={styles.orgStatValue}>{org.sites_count || 0}</Text>
                    <Text style={styles.orgStatLabel}>Sites</Text>
                  </View>
                  <View style={styles.orgStat}>
                    <Text style={styles.orgStatValue}>{org.users_count || 0}</Text>
                    <Text style={styles.orgStatLabel}>Users</Text>
                  </View>
                  <View style={styles.orgStat}>
                    <Text style={styles.orgStatValue}>{org.recipes_count || 0}</Text>
                    <Text style={styles.orgStatLabel}>Recipes</Text>
                  </View>
                  <View style={styles.orgStat}>
                    <Text style={styles.orgStatValue}>{org.suppliers_count || 0}</Text>
                    <Text style={styles.orgStatLabel}>Suppliers</Text>
                  </View>
                  <View style={styles.orgStat}>
                    <Text style={styles.orgStatValue}>{org.shopping_lists_count || 0}</Text>
                    <Text style={styles.orgStatLabel}>Lists</Text>
                  </View>
                </View>
                
                <Pressable 
                  style={styles.manageButton}
                  onPress={() => {
                    if (!org.id) {
                      Alert.alert('Error', 'Invalid organization ID');
                      return;
                    }
                    router.push({
                      pathname: '/manage-organization',
                      params: { id: String(org.id), name: org.name || 'Organization' }
                    });
                  }}
                >
                  <Text style={styles.manageButtonText}>Manage Organization</Text>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="business-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No Organizations Yet</Text>
            <Text style={styles.emptySubtext}>
              Create your first organization to get started
            </Text>
            {isSuperUser ? (
              <Pressable 
                style={styles.emptyButton}
                onPress={() => setIsCreating(true)}
              >
                <Ionicons name="add-circle" size={20} color={COLORS.background} />
                <Text style={styles.emptyButtonText}>Create Organization</Text>
              </Pressable>
            ) : (
              <Text style={styles.emptySubtext}>Contact your administrator to create an organization.</Text>
            )}
          </View>
        )}

        <Text style={styles.pullRefreshHint}>Pull down to refresh</Text>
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
  addButton: {
    backgroundColor: COLORS.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  formCard: {
    backgroundColor: COLORS.backgroundLight,
    margin: 16,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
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
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.foreground,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    backgroundColor: COLORS.background,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeTextActive: {
    color: COLORS.background,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  listSection: {
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  orgCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  orgHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orgIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgInfo: {
    flex: 1,
  },
  orgName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  orgType: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  orgActions: {
    flexDirection: 'row',
    gap: 3,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  orgStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  orgStat: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '20%',
    paddingVertical: 4,
    marginBottom: 12,
  },
  orgStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  orgStatLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary + '15',
    paddingVertical: 12,
    borderRadius: 8,
  },
  manageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
    gap: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 8,
  },
  emptyButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  pullRefreshHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    paddingVertical: 20,
  },
});
