import { View, Text, StyleSheet, ScrollView, Pressable, Alert, FlatList } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function SiteDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const siteId = params.id as string;
  
  const [site, setSite] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'details' | 'users' | 'suppliers'>('details');
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddSupplier, setShowAddSupplier] = useState(false);

  const getUserId = (u: any): string => String(u?.user_id ?? u?.userId ?? u?.id ?? '');
  const getUserName = (u: any): string => u?.user_name ?? u?.userName ?? u?.name ?? 'Unknown User';
  const getUserEmail = (u: any): string => u?.user_email ?? u?.userEmail ?? u?.email ?? '';
  const getUserRole = (u: any): string | null => u?.user_role ?? u?.userRole ?? null;

  const getSupplierId = (s: any): string => String(s?.supplier_id ?? s?.supplierId ?? s?.id ?? '');
  const getSupplierName = (s: any): string => s?.supplier_name ?? s?.supplierName ?? s?.name ?? 'Unknown Supplier';
  const getSupplierContact = (s: any): string => s?.supplier_contact ?? s?.supplierContact ?? s?.contactPerson ?? s?.email ?? '';
  const getSupplierAccountNumber = (s: any): string | null => s?.account_number ?? s?.accountNumber ?? null;

  useEffect(() => {
    if (!siteId) return;
    loadSiteData();
  }, [siteId]);

  const loadSiteData = async () => {
    setLoading(true);
    try {
      const [siteData, usersData, suppliersData] = await Promise.all([
        backendService.getSite(siteId),
        backendService.getLocationUsers(siteId),
        backendService.getLocationSuppliers(siteId),
      ]);
      setSite(siteData);
      setUsers(usersData);
      setSuppliers(suppliersData);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load site data');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableUsers = async () => {
    try {
      const data = await backendService.getUsers();
      const assignedUserIds = new Set(users.map((u: any) => getUserId(u)).filter(Boolean));
      setAllUsers(data.filter((u: any) => {
        const id = String(u?.id ?? u?.user_id ?? u?.userId ?? '');
        return !!id && !assignedUserIds.has(id);
      }));
      setShowAddUser(true);
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  };

  const loadAvailableSuppliers = async () => {
    try {
      const data = await backendService.getSuppliers();
      const addedSupplierIds = new Set(suppliers.map((s: any) => getSupplierId(s)).filter(Boolean));
      setAllSuppliers(data.filter((s: any) => {
        const id = String(s?.id ?? s?.supplier_id ?? s?.supplierId ?? '');
        return !!id && !addedSupplierIds.has(id);
      }));
      setShowAddSupplier(true);
    } catch (e) {
      console.error('Failed to load suppliers:', e);
    }
  };

  const handleAssignUser = async (userId: string) => {
    if (!userId || userId === 'undefined' || userId === 'null') {
      Alert.alert('Error', 'Invalid user selected');
      return;
    }
    try {
      await backendService.assignUserToLocation(siteId, userId);
      setShowAddUser(false);
      loadSiteData();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to assign user');
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (!userId || userId === 'undefined' || userId === 'null') {
      Alert.alert('Error', 'Invalid user selected');
      return;
    }
    Alert.alert(
      'Remove User',
      'Are you sure you want to remove this user from the site?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.removeUserFromLocation(siteId, userId);
              loadSiteData();
            } catch (e) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Failed to remove user');
            }
          },
        },
      ]
    );
  };

  const handleAddSupplier = async (supplierId: string) => {
    if (!supplierId || supplierId === 'undefined' || supplierId === 'null') {
      Alert.alert('Error', 'Invalid supplier selected');
      return;
    }
    try {
      await backendService.addSupplierToLocation(siteId, supplierId);
      setShowAddSupplier(false);
      loadSiteData();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to add supplier');
    }
  };

  const handleRemoveSupplier = async (supplierId: string) => {
    if (!supplierId || supplierId === 'undefined' || supplierId === 'null') {
      Alert.alert('Error', 'Invalid supplier selected');
      return;
    }
    Alert.alert(
      'Remove Supplier',
      'Are you sure you want to remove this supplier from the site?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.removeSupplierFromLocation(siteId, supplierId);
              loadSiteData();
            } catch (e) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Failed to remove supplier');
            }
          },
        },
      ]
    );
  };

  const getAddressString = () => {
    if (!site?.address) return 'No address';
    if (typeof site.address === 'string') return site.address;
    const { street, city, country } = site.address;
    return [street, city, country].filter(Boolean).join(', ') || 'No address';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Site Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.centerContent}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>{site?.name || 'Site Details'}</Text>
        <Pressable onPress={() => router.push(`/edit-site?id=${siteId}`)}>
          <Ionicons name="create-outline" size={24} color={COLORS.foreground} />
        </Pressable>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <Pressable 
          style={[styles.tab, activeTab === 'details' && styles.tabActive]}
          onPress={() => setActiveTab('details')}
        >
          <Text style={[styles.tabText, activeTab === 'details' && styles.tabTextActive]}>Details</Text>
        </Pressable>
        <Pressable 
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Users ({users.length})
          </Text>
        </Pressable>
        <Pressable 
          style={[styles.tab, activeTab === 'suppliers' && styles.tabActive]}
          onPress={() => setActiveTab('suppliers')}
        >
          <Text style={[styles.tabText, activeTab === 'suppliers' && styles.tabTextActive]}>
            Suppliers ({suppliers.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {/* Details Tab */}
        {activeTab === 'details' && (
          <View style={styles.section}>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={20} color={COLORS.accent} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Address</Text>
                  <Text style={styles.infoValue}>{getAddressString()}</Text>
                </View>
              </View>
              
              {site?.phone && (
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={20} color={COLORS.accent} />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Phone</Text>
                    <Text style={styles.infoValue}>{site.phone}</Text>
                  </View>
                </View>
              )}
              
              {site?.email && (
                <View style={styles.infoRow}>
                  <Ionicons name="mail-outline" size={20} color={COLORS.accent} />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Email</Text>
                    <Text style={styles.infoValue}>{site.email}</Text>
                  </View>
                </View>
              )}
              
              <View style={styles.infoRow}>
                <Ionicons name="information-circle-outline" size={20} color={COLORS.accent} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Status</Text>
                  <View style={[styles.statusBadge, site?.isActive ? styles.statusActive : styles.statusInactive]}>
                    <Text style={[styles.statusText, site?.isActive ? styles.statusTextActive : styles.statusTextInactive]}>
                      {site?.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <View style={styles.section}>
            {!showAddUser ? (
              <Pressable style={styles.addButton} onPress={loadAvailableUsers}>
                <Ionicons name="add" size={20} color={COLORS.background} />
                <Text style={styles.addButtonText}>Assign User</Text>
              </Pressable>
            ) : (
              <View style={styles.addSection}>
                <View style={styles.addSectionHeader}>
                  <Text style={styles.addSectionTitle}>Select User to Assign</Text>
                  <Pressable onPress={() => setShowAddUser(false)}>
                    <Ionicons name="close" size={24} color={COLORS.textMuted} />
                  </Pressable>
                </View>
                {allUsers.length === 0 ? (
                  <Text style={styles.emptyText}>No available users</Text>
                ) : (
                  allUsers.map((user) => (
                    <Pressable
                      key={String(user.id ?? user.user_id ?? user.userId)}
                      style={styles.selectItem}
                      onPress={() => handleAssignUser(String(user.id ?? user.user_id ?? user.userId ?? ''))}
                    >
                      <View>
                        <Text style={styles.selectItemTitle}>{user.name ?? getUserName(user)}</Text>
                        <Text style={styles.selectItemSubtitle}>{user.email ?? getUserEmail(user)}</Text>
                      </View>
                      <Ionicons name="add-circle-outline" size={24} color={COLORS.primary} />
                    </Pressable>
                  ))
                )}
              </View>
            )}

            {users.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color={COLORS.textMuted} />
                <Text style={styles.emptyStateText}>No users assigned to this site</Text>
              </View>
            ) : (
              users.map((user) => (
                <View key={String(user.id ?? user.user_id ?? user.userId)} style={styles.listItem}>
                  <View style={styles.listItemContent}>
                    <View style={styles.userAvatar}>
                      <Text style={styles.userAvatarText}>
                        {getUserName(user).charAt(0).toUpperCase() || 'U'}
                      </Text>
                    </View>
                    <View style={styles.listItemInfo}>
                      <Text style={styles.listItemTitle}>{getUserName(user)}</Text>
                      <Text style={styles.listItemSubtitle}>{getUserEmail(user)}</Text>
                      {getUserRole(user) && (
                        <View style={styles.roleBadge}>
                          <Text style={styles.roleText}>{getUserRole(user)}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Pressable onPress={() => handleRemoveUser(getUserId(user))} style={styles.removeButton}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        )}

        {/* Suppliers Tab */}
        {activeTab === 'suppliers' && (
          <View style={styles.section}>
            {!showAddSupplier ? (
              <Pressable style={styles.addButton} onPress={loadAvailableSuppliers}>
                <Ionicons name="add" size={20} color={COLORS.background} />
                <Text style={styles.addButtonText}>Add Supplier</Text>
              </Pressable>
            ) : (
              <View style={styles.addSection}>
                <View style={styles.addSectionHeader}>
                  <Text style={styles.addSectionTitle}>Select Supplier to Add</Text>
                  <Pressable onPress={() => setShowAddSupplier(false)}>
                    <Ionicons name="close" size={24} color={COLORS.textMuted} />
                  </Pressable>
                </View>
                {allSuppliers.length === 0 ? (
                  <Text style={styles.emptyText}>No available suppliers</Text>
                ) : (
                  allSuppliers.map((supplier) => (
                    <Pressable
                      key={String(supplier.id ?? supplier.supplier_id ?? supplier.supplierId)}
                      style={styles.selectItem}
                      onPress={() => handleAddSupplier(String(supplier.id ?? supplier.supplier_id ?? supplier.supplierId ?? ''))}
                    >
                      <View>
                        <Text style={styles.selectItemTitle}>{supplier.name ?? getSupplierName(supplier)}</Text>
                        <Text style={styles.selectItemSubtitle}>
                          {supplier.contactPerson || supplier.email || 'No contact info'}
                        </Text>
                      </View>
                      <Ionicons name="add-circle-outline" size={24} color={COLORS.primary} />
                    </Pressable>
                  ))
                )}
              </View>
            )}

            {suppliers.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="business-outline" size={48} color={COLORS.textMuted} />
                <Text style={styles.emptyStateText}>No suppliers linked to this site</Text>
              </View>
            ) : (
              suppliers.map((supplier) => (
                <View key={String(supplier.id ?? supplier.supplier_id ?? supplier.supplierId)} style={styles.listItem}>
                  <View style={styles.listItemContent}>
                    <View style={[styles.supplierIcon, { backgroundColor: COLORS.primary + '20' }]}>
                      <Ionicons name="business" size={20} color={COLORS.primary} />
                    </View>
                    <View style={styles.listItemInfo}>
                      <Text style={styles.listItemTitle}>{getSupplierName(supplier)}</Text>
                      <Text style={styles.listItemSubtitle}>
                        {getSupplierContact(supplier) || 'No contact'}
                      </Text>
                      {getSupplierAccountNumber(supplier) && (
                        <Text style={styles.accountNumber}>Account: {getSupplierAccountNumber(supplier)}</Text>
                      )}
                    </View>
                  </View>
                  <Pressable onPress={() => handleRemoveSupplier(getSupplierId(supplier))} style={styles.removeButton}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                  </Pressable>
                </View>
              ))
            )}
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
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 24,
    gap: 16,
  },
  infoCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoContent: {
    flex: 1,
    gap: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    color: COLORS.foreground,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  statusActive: {
    backgroundColor: COLORS.success + '20',
  },
  statusInactive: {
    backgroundColor: COLORS.textMuted + '20',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextActive: {
    color: COLORS.success,
  },
  statusTextInactive: {
    color: COLORS.textMuted,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  addButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  addSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  addSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  selectItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  selectItemSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  listItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: 'bold',
  },
  supplierIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listItemInfo: {
    flex: 1,
    gap: 4,
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  listItemSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  roleBadge: {
    backgroundColor: COLORS.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 11,
    color: COLORS.accent,
    fontWeight: '600',
  },
  accountNumber: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  removeButton: {
    padding: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 16,
    color: COLORS.textMuted,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingVertical: 24,
  },
});