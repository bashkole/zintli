import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService, { AuthenticationError } from '../src/services/backend-api';
import { confirmDelete } from '../src/utils/confirmDelete';
import { navigationEmitter } from '../src/utils/navigation';

export default function ManageOrganizationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orgId = params.id as string; // UUID string, not number
  const orgName = params.name as string;
  
  const [users, setUsers] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [shoppingLists, setShoppingLists] = useState<any[]>([]);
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

  const normalizedOrgId = String(orgId || '').trim().toLowerCase();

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

  const filterByOrganization = (items: any[]): any[] => {
    if (!Array.isArray(items)) {
      return [];
    }

    if (!normalizedOrgId) {
      return items;
    }

    let hasOrgMetadata = false;
    const filtered = items.filter((item) => {
      const itemOrg = getOrgIdentifier(item);
      if (itemOrg === null) {
        return false;
      }
      hasOrgMetadata = true;
      return itemOrg === normalizedOrgId;
    });

    if (!hasOrgMetadata) {
      return items;
    }

    return filtered;
  };

  const loadData = async () => {
    // If redirect is in progress, don't try to load data
    if (navigationEmitter.isRedirectingToLogin()) {
      console.log('🚪 Redirect in progress, skipping organization data load');
      return;
    }

    try {
      const [
        usersResult,
        sitesResult,
        suppliersResult,
        shoppingListsResult,
      ] = await Promise.allSettled([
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

      const allUsers = usersResult.status === 'fulfilled' ? usersResult.value : [];
      if (usersResult.status === 'rejected') {
        console.error('❌ Failed to load users for organization:', usersResult.reason);
      }
      const norm = (s: string | number | undefined | null) =>
        (s !== undefined && s !== null ? String(s).trim().toLowerCase() : '');
      const orgUsers = Array.isArray(allUsers)
        ? allUsers.filter((user) => {
            if (!normalizedOrgId) {
              return true;
            }
            if (norm(user?.organization_id) === normalizedOrgId) return true;
            if (norm(user?.organizationId) === normalizedOrgId) return true;
            if (user?.raw?.organizationId && norm(user.raw.organizationId) === normalizedOrgId) return true;
            if (user?.raw?.organization_id && norm(user.raw.organization_id) === normalizedOrgId) return true;
            const inferredOrg = getOrgIdentifier({
              organization: user?.organization,
              profile: user?.profile,
            });
            return inferredOrg ? norm(inferredOrg) === normalizedOrgId : false;
          })
        : [];
      setUsers(orgUsers);

      if (sitesResult.status === 'rejected') {
        console.error('❌ Failed to load sites for organization:', sitesResult.reason);
      }
      const siteData = sitesResult.status === 'fulfilled' ? sitesResult.value : [];
      setSites(filterByOrganization(Array.isArray(siteData) ? siteData : []));

      if (suppliersResult.status === 'rejected') {
        console.error('❌ Failed to load suppliers for organization:', suppliersResult.reason);
      }
      const supplierData = suppliersResult.status === 'fulfilled' ? suppliersResult.value : [];
      setSuppliers(filterByOrganization(Array.isArray(supplierData) ? supplierData : []));

      if (shoppingListsResult.status === 'rejected') {
        console.error('❌ Failed to load shopping lists for organization:', shoppingListsResult.reason);
      }
      const shoppingListData = shoppingListsResult.status === 'fulfilled' ? shoppingListsResult.value : [];
      setShoppingLists(filterByOrganization(Array.isArray(shoppingListData) ? shoppingListData : []));
    } catch (error) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      if (error instanceof AuthenticationError || navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping organization data load');
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load organization data:', error);
      Alert.alert('Error', 'Failed to load organization details. Please try again later.');
    } finally {
      // Recipes will be loaded when backend is connected
      setRecipes([]);
    }
  };

  const formatSiteLocation = (site: any): string => {
    const parts = [
      site?.address ?? site?.address_line1 ?? '',
      site?.city ?? '',
      site?.region ?? site?.state ?? '',
      site?.country ?? '',
    ].filter(Boolean);
    return parts.join(', ');
  };

  const formatSupplierMeta = (supplier: any): string => {
    const contact =
      supplier?.contact_person ??
      supplier?.contactPerson ??
      supplier?.contact_name ??
      supplier?.contactName ??
      '';
    const email = supplier?.email ?? supplier?.contact_email ?? supplier?.contactEmail ?? '';
    const status = supplier?.isActive === false || supplier?.active === false ? 'Inactive' : 'Active';

    return [contact, email, status].filter(Boolean).join(' • ');
  };

  const formatShoppingListMeta = (list: any): string => {
    const supplierName =
      list?.supplier ??
      list?.supplier_name ??
      list?.vendor?.name ??
      list?.preferred_supplier?.name ??
      '';
    const siteName = list?.site?.name ?? list?.location?.name ?? list?.site_name ?? '';
    const rawItemCount =
      list?.itemCount ??
      list?.items_count ??
      (Array.isArray(list?.items) ? list.items.length : undefined);
    const numericItemCount =
      rawItemCount !== undefined && rawItemCount !== null && rawItemCount !== ''
        ? Number(rawItemCount)
        : undefined;
    const itemCount =
      typeof numericItemCount === 'number' && Number.isFinite(numericItemCount)
        ? numericItemCount
        : undefined;

    const parts = [
      supplierName ? `Supplier: ${supplierName}` : '',
      siteName ? `Site: ${siteName}` : '',
      itemCount !== undefined && itemCount >= 0 ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : '',
    ].filter(Boolean);

    return parts.join(' • ');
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
            <Ionicons name="location-outline" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Sites & Locations</Text>
              <Text style={styles.infoValue}>
                {sites.length} {sites.length === 1 ? 'site' : 'sites'}
              </Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="bag-handle-outline" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Suppliers</Text>
              <Text style={styles.infoValue}>
                {suppliers.length} {suppliers.length === 1 ? 'supplier' : 'suppliers'}
              </Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="cart-outline" size={24} color={COLORS.primary} />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Shopping Lists</Text>
              <Text style={styles.infoValue}>
                {shoppingLists.length} {shoppingLists.length === 1 ? 'list' : 'lists'}
              </Text>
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

        {/* Sites Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sites & Locations</Text>

          {sites.length > 0 ? (
            sites.map((site, index) => {
              const siteKey = site?.id ?? site?.uuid ?? site?.slug ?? `site-${index}`;
              const locationLine = formatSiteLocation(site);

              return (
                <View key={siteKey} style={styles.entityCard}>
                  <View style={styles.entityIcon}>
                    <Ionicons name="location-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.entityInfo}>
                    <Text style={styles.entityTitle}>{site?.name || 'Unnamed Site'}</Text>
                    {locationLine ? <Text style={styles.entitySubtitle}>{locationLine}</Text> : null}
                    {site?.tax_region ? (
                      <Text style={styles.entityMeta}>Tax Region: {site.tax_region}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="location-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No sites yet</Text>
              <Text style={styles.emptySubtext}>Create sites to manage locations for this organization</Text>
            </View>
          )}
        </View>

        {/* Suppliers Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Suppliers</Text>

          {suppliers.length > 0 ? (
            suppliers.map((supplier, index) => {
              const supplierKey = supplier?.id ?? supplier?.uuid ?? supplier?.slug ?? `supplier-${index}`;
              const supplierMeta = formatSupplierMeta(supplier);

              return (
                <View key={supplierKey} style={styles.entityCard}>
                  <View style={styles.entityIcon}>
                    <Ionicons name="bag-handle-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.entityInfo}>
                    <Text style={styles.entityTitle}>{supplier?.name || 'Unnamed Supplier'}</Text>
                    {supplier?.notes ? (
                      <Text style={styles.entitySubtitle}>{supplier.notes}</Text>
                    ) : null}
                    {supplierMeta ? <Text style={styles.entityMeta}>{supplierMeta}</Text> : null}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="bag-handle-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No suppliers yet</Text>
              <Text style={styles.emptySubtext}>Connect suppliers to streamline purchasing</Text>
            </View>
          )}
        </View>

        {/* Shopping Lists Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Shopping Lists</Text>

          {shoppingLists.length > 0 ? (
            shoppingLists.map((list, index) => {
              const listKey = list?.id ?? list?.uuid ?? list?.slug ?? `shopping-list-${index}`;
              const meta = formatShoppingListMeta(list);

              return (
                <View key={listKey} style={styles.entityCard}>
                  <View style={styles.entityIcon}>
                    <Ionicons name="cart-outline" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.entityInfo}>
                    <Text style={styles.entityTitle}>{list?.name || 'Untitled List'}</Text>
                    {list?.description ? (
                      <Text style={styles.entitySubtitle}>{list.description}</Text>
                    ) : null}
                    {meta ? <Text style={styles.entityMeta}>{meta}</Text> : null}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="cart-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No shopping lists yet</Text>
              <Text style={styles.emptySubtext}>Create shopping lists to manage purchasing workflows</Text>
            </View>
          )}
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
  entityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  entityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entityInfo: {
    flex: 1,
    gap: 4,
  },
  entityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  entitySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  entityMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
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

