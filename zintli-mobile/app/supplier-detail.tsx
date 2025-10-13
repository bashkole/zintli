import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function SupplierDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierId = params.id as string;

  const [supplier, setSupplier] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSupplierDetails();
    loadAccounts();
  }, []);

  const loadSupplierDetails = async () => {
    try {
      const allSuppliers = await backendService.getSuppliers();
      const found = allSuppliers.find(s => s.id === Number(supplierId));
      
      if (found) {
        // Parse description field
        const parsed = parseSupplierDescription(found.description || '');
        setSupplier({
          ...found,
          email: parsed.email || 'No email provided',
          phone: parsed.phone || 'No phone provided',
          address: parsed.address || 'No address provided',
          country: parsed.country || '',
          region: parsed.region || '',
          order_cut_time: parsed.orderCutTime || '14:00',
          notes: parsed.notes || '',
        });
      } else {
        Alert.alert('Error', 'Supplier not found');
        router.back();
      }
    } catch (error) {
      console.error('Failed to load supplier:', error);
      Alert.alert('Error', 'Failed to load supplier details');
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const allAccounts = await backendService.getSupplierAccounts(Number(supplierId));
      console.log(`📋 Loaded ${allAccounts.length} accounts for supplier ${supplierId}`);
      setAccounts(allAccounts);
    } catch (error) {
      console.error('Failed to load accounts:', error);
      setAccounts([]);
    }
  };

  const parseSupplierDescription = (description: string) => {
    const parts: any = {};
    const regex = /(\w+(?:\s+\w+)*):\s*([^,]*?)(?=,\s*\w+(?:\s+\w+)*:|$)/g;
    let match;
    
    while ((match = regex.exec(description)) !== null) {
      const key = match[1].toLowerCase().replace(/\s+/g, '_');
      const value = match[2].trim();
      parts[key] = value;
    }
    
    return {
      email: parts.email || '',
      phone: parts.phone || '',
      address: parts.address || '',
      country: parts.country || '',
      region: parts.region || '',
      orderCutTime: parts.order_cut_time || '14:00',
      notes: parts.notes || '',
    };
  };

  const handleDelete = async () => {
    Alert.alert(
      'Delete Supplier',
      `Are you sure you want to delete "${supplier?.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.deleteSupplier(Number(supplierId));
              Alert.alert('Success', 'Supplier deleted successfully');
              router.back();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete supplier');
            }
          }
        }
      ]
    );
  };

  if (loading || !supplier) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Loading...</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: COLORS.textMuted }}>Loading supplier details...</Text>
        </View>
      </View>
    );
  }

  const generateAccountBarcode = (accountNumber: string, supplierId: number): string => {
    const supplierCode = String(supplierId).padStart(3, '0');
    const accountHash = accountNumber.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const accountCode = String(accountHash).padStart(6, '0').slice(-6);
    const baseCode = `200${supplierCode}${accountCode}`;

    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(baseCode[i]);
      sum += (i % 2 === 0) ? digit : digit * 3;
    }
    const checksum = (10 - (sum % 10)) % 10;

    return baseCode + checksum;
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>{supplier.name}</Text>
        <Pressable onPress={() => router.push({
          pathname: '/edit-supplier',
          params: { 
            id: params.id, 
            name: supplier.name,
            email: supplier.email,
            phone: supplier.phone,
            address: supplier.address,
            country: supplier.country,
            region: supplier.region,
          }
        })}>
          <Ionicons name="create-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          
          <Pressable 
            style={styles.contactItem}
            onPress={() => Linking.openURL(`tel:${supplier.phone}`)}
          >
            <Ionicons name="call" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>{supplier.phone}</Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <Pressable 
            style={styles.contactItem}
            onPress={() => Linking.openURL(`mailto:${supplier.email}`)}
          >
            <Ionicons name="mail" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>{supplier.email}</Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>

          <View style={styles.contactItem}>
            <Ionicons name="location" size={20} color={COLORS.primary} />
            <Text style={styles.contactText}>{supplier.address}</Text>
          </View>
        </View>

        {/* Order Cut-off Time */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <View style={styles.infoBox}>
            <Ionicons name="time" size={18} color={COLORS.accent} />
            <Text style={styles.infoText}>
              Order cut-off time: {supplier.order_cut_time}
            </Text>
          </View>
        </View>

        {/* Additional Notes */}
        {supplier.notes && supplier.notes.trim() && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{supplier.notes}</Text>
            </View>
          </View>
        )}

        {/* Supplier Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Linked Accounts ({accounts.length})</Text>
            <Pressable onPress={() => router.push({
              pathname: '/add-supplier-account',
              params: { supplierId: supplierId, supplierName: supplier.name }
            })}>
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            </Pressable>
          </View>

          {accounts.length > 0 ? (
            accounts.map((account) => (
              <View key={account.id} style={styles.accountCard}>
                <View style={styles.accountHeader}>
                  <Ionicons name="card" size={20} color={COLORS.primary} />
                  <View style={styles.accountInfo}>
                    <Text style={styles.accountNumber}>{account.account_number}</Text>
                    <Text style={styles.accountUser}>{account.user_name || 'Unknown User'}</Text>
                    <Text style={styles.accountSite}>{account.site_name || 'No site'}</Text>
                    {account.account_barcode && (
                      <View style={styles.barcodeRow}>
                        <Ionicons name="barcode" size={14} color={COLORS.accent} />
                        <Text style={styles.barcodeText}>{account.account_barcode}</Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.statusBadge, account.is_active && styles.statusActive]}>
                    <Text style={styles.statusText}>{account.is_active ? 'Active' : 'Inactive'}</Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyAccountsCard}>
              <Ionicons name="card-outline" size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No accounts linked yet</Text>
              <Text style={styles.emptySubtext}>Tap + to add an account</Text>
            </View>
          )}
        </View>

        {/* Opening Hours - Coming Soon */}
        {supplier.opening_hours ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Opening Hours</Text>
            <View style={styles.hoursCard}>
              {Object.entries(supplier.opening_hours).map(([day, hours]: [string, any]) => (
                <View key={day} style={styles.hourRow}>
                  <Text style={styles.dayText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                  <Text style={styles.hoursText}>
                    {hours.open === 'Closed' ? 'Closed' : `${hours.open} - ${hours.close}`}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.comingSoonCard}>
              <Ionicons name="time-outline" size={24} color={COLORS.accent} />
              <View style={{ flex: 1 }}>
                <Text style={styles.comingSoonTitle}>Opening Hours</Text>
                <Text style={styles.comingSoonText}>
                  Add opening hours to this supplier in a future update.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable style={styles.deleteButton} onPress={handleDelete}>
            <Ionicons name="trash" size={20} color={COLORS.error} />
            <Text style={styles.deleteButtonText}>Delete Supplier</Text>
          </Pressable>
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
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginBottom: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  contactText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.foreground,
  },
  hoursCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
    minWidth: 100,
  },
  hoursText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent + '20',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.foreground,
    fontWeight: '600',
  },
  accountCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accountInfo: {
    flex: 1,
    gap: 4,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  barcodeText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: COLORS.accent,
    fontWeight: '600',
  },
  accountNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  accountUser: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  accountSite: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.textMuted + '30',
  },
  statusActive: {
    backgroundColor: COLORS.primary + '30',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  actionsSection: {
    paddingBottom: 40,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.error + '15',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.error,
  },
  notesCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notesText: {
    fontSize: 15,
    color: COLORS.foreground,
    lineHeight: 22,
  },
  comingSoonCard: {
    backgroundColor: COLORS.accent + '15',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.accent,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  comingSoonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
    marginBottom: 4,
  },
  comingSoonText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  accountCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accountInfo: {
    flex: 1,
    gap: 4,
  },
  accountNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  accountUser: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  accountSite: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.textMuted + '30',
  },
  statusActive: {
    backgroundColor: COLORS.primary + '30',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  barcodeText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: COLORS.accent,
    fontWeight: '600',
  },
  emptyAccountsCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 32,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  hoursCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
    minWidth: 100,
  },
  hoursText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
});

