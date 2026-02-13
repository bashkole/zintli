import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import { SUPPLIER_COLORS } from '../src/constants/supplierColors';
import backendService from '../src/services/backend-api';
import BarcodeDisplay from '../src/components/BarcodeDisplay';
import BarcodeOverlay from '../src/components/BarcodeOverlay';

const WEEKDAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function sortHoursByWeekday(entries: [string, any][]): [string, any][] {
  const order = (day: string) => {
    const i = WEEKDAY_ORDER.indexOf(day.toLowerCase());
    return i === -1 ? 999 : i;
  };
  return [...entries].sort(([a], [b]) => order(a) - order(b));
}

export default function SupplierDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierId = params.id as string;

  const [supplier, setSupplier] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingHours, setEditingHours] = useState(false);
  const [supplierColor, setSupplierColor] = useState<string | null>(null);
  const [barcodeOverlay, setBarcodeOverlay] = useState<{ visible: boolean; barcode: string; supplierName: string; supplierId?: string; barcodeEncoding?: string }>({
    visible: false,
    barcode: '',
    supplierName: '',
    supplierId: undefined,
    barcodeEncoding: undefined,
  });
  const [hours, setHours] = useState<any>({
    monday: { open: '08:00', close: '17:00' },
    tuesday: { open: '08:00', close: '17:00' },
    wednesday: { open: '08:00', close: '17:00' },
    thursday: { open: '08:00', close: '17:00' },
    friday: { open: '08:00', close: '17:00' },
    saturday: { open: '09:00', close: '13:00' },
    sunday: { open: 'Closed', close: 'Closed' },
  });

  useEffect(() => {
    loadSupplierDetails();
  }, []);

  const normalizeAccount = (a: any) => ({
    ...a,
    account_number: a.account_number ?? a.accountNumber,
    account_barcode: a.account_barcode ?? a.accountNumber ?? a.account_number,
    barcode_encoding: a.barcode_encoding ?? a.barcodeEncoding ?? 'CODE128',
    site_name: a.site_name ?? a.locationName ?? a.locationId ?? 'Site',
    is_active: a.is_active ?? a.isActive ?? true,
  });

  const loadSupplierDetails = async () => {
    try {
      const normalizedSupplierId = String(supplierId);
      const detail = await backendService.getSupplierDetail(normalizedSupplierId);
      if (!detail) {
        Alert.alert('Error', 'Supplier not found');
        router.back();
        return;
      }
      const parsed = parseSupplierDescription(detail.description || '');
      const openingHours = detail.openingHours ?? detail.opening_hours;
      setSupplierColor(detail.color ?? null);
      setSupplier({
        ...detail,
        opening_hours: openingHours,
        email: parsed.email || 'No email provided',
        phone: parsed.phone || 'No phone provided',
        address: parsed.address || 'No address provided',
        country: parsed.country || '',
        region: parsed.region || '',
        order_cut_time: parsed.orderCutTime || '14:00',
        notes: parsed.notes || '',
      });
      const accountsList = Array.isArray(detail.accounts) ? detail.accounts : [];
      setAccounts(accountsList.map(normalizeAccount));
    } catch (error) {
      console.error('Failed to load supplier:', error);
      Alert.alert('Error', 'Failed to load supplier details');
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const detail = await backendService.getSupplierDetail(String(supplierId));
      const accountsList = Array.isArray(detail?.accounts) ? detail.accounts : [];
      setAccounts(accountsList.map(normalizeAccount));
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

  const handleDeleteSupplier = async () => {
    console.log('🗑️ Delete supplier called with:', { supplierId, supplier: supplier?.id, supplierName: supplier?.name });
    
    if (!supplierId) {
      console.error('❌ Supplier ID is missing from params');
      Alert.alert('Error', 'Invalid supplier ID: ID is missing');
      return;
    }
    
    // Supplier IDs are UUIDs (strings), not numbers
    const id = String(supplierId);
    if (!id || id.trim() === '') {
      console.error('❌ Supplier ID is invalid:', supplierId);
      Alert.alert('Error', `Invalid supplier ID: "${supplierId}"`);
      return;
    }
    
    if (!supplier || !supplier.id) {
      console.error('❌ Supplier data is missing:', { supplier, supplierId });
      Alert.alert('Error', 'Supplier data not loaded. Please try again.');
      return;
    }
    
    console.log('✅ Valid supplier ID for deletion:', id);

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
              await backendService.deleteSupplier(id);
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

  const handleDeleteAccount = async (account: any) => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete account "${account.account_number}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await backendService.deleteSupplierAccount(supplierId, account.id);
              Alert.alert('Success', 'Account deleted successfully');
              await loadAccounts();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete account');
            }
          }
        }
      ]
    );
  };

  const handleSaveColor = async (color: string | null) => {
    try {
      await backendService.updateSupplier(supplierId, {
        name: supplier.name,
        opening_hours: supplier.openingHours ?? supplier.opening_hours,
        color: color ?? undefined,
      });
      setSupplierColor(color);
      setSupplier((s) => (s ? { ...s, color: color ?? undefined } : s));
      Alert.alert('Success', 'Supplier color saved');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save color');
    }
  };

  const handleSaveHours = async () => {
    try {
      await backendService.updateSupplier(supplierId, {
        name: supplier.name,
        opening_hours: hours,
      });
      
      setEditingHours(false);
      await loadSupplierDetails();
      Alert.alert('Success', 'Opening hours saved successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save opening hours');
    }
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

  const openingHours = supplier.openingHours ?? supplier.opening_hours;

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
            color: supplier.color ?? undefined,
          }
        })}>
          <Ionicons name="create-outline" size={24} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        {/* Supplier Color */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Supplier Color</Text>
          <Text style={styles.colorHelpText}>Badge shown next to ingredients from this supplier</Text>
          <View style={styles.colorGrid}>
            {SUPPLIER_COLORS.map((hex) => (
              <Pressable
                key={hex}
                onPress={() => handleSaveColor(supplierColor === hex ? null : hex)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: hex },
                  supplierColor === hex && styles.colorSwatchSelected,
                ]}
              >
                {supplierColor === hex && (
                  <Ionicons name="checkmark" size={16} color="#fff" style={styles.colorCheck} />
                )}
              </Pressable>
            ))}
          </View>
        </View>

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
            accounts.map((account) => {
              const accountBarcode = account.account_barcode ?? account.accountNumber ?? account.account_number ?? '';
              return (
                <View key={account.id} style={styles.accountCard}>
                  <View style={styles.accountHeader}>
                    <Ionicons name="card" size={20} color={COLORS.primary} />
                    <View style={styles.accountInfo}>
                      <Text style={styles.accountNumber}>{account.account_number || account.accountNumber || '—'}</Text>
                      <Text style={styles.accountSite}>{account.site_name || 'No site'}</Text>
                      {accountBarcode ? (
                        <Pressable
                          style={styles.barcodeRow}
                          onPress={() => setBarcodeOverlay({
                            visible: true,
                            barcode: accountBarcode,
                            supplierName: supplier?.name ?? '',
                            supplierId: supplierId,
                            barcodeEncoding: account.barcode_encoding ?? account.barcodeEncoding ?? 'CODE128',
                          })}
                        >
                          <BarcodeDisplay
                            barcode={accountBarcode}
                            format={(account.barcode_encoding ?? account.barcodeEncoding ?? 'CODE128') as 'EAN13' | 'EAN8' | 'CODE128'}
                            width={120}
                            height={30}
                            showText={true}
                          />
                          <Text style={styles.showBarcodeHint}>Tap to show at store</Text>
                        </Pressable>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.statusBadge, account.is_active && styles.statusActive]}>
                        <Text style={styles.statusText}>{account.is_active ? 'Active' : 'Inactive'}</Text>
                      </View>
                      <Pressable onPress={() => handleDeleteAccount(account)} style={styles.accountDeleteButton}>
                        <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyAccountsCard}>
              <Ionicons name="card-outline" size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No accounts linked yet</Text>
              <Text style={styles.emptySubtext}>Tap + to add an account</Text>
            </View>
          )}
        </View>

        {/* Opening Hours */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Opening Hours</Text>
            {!editingHours && (
              <Pressable onPress={() => {
                if (openingHours) {
                  setHours(openingHours);
                }
                setEditingHours(true);
              }}>
                <Ionicons name={openingHours ? "create-outline" : "add-circle"} size={24} color={COLORS.primary} />
              </Pressable>
            )}
          </View>

          {editingHours ? (
            <View style={styles.hoursEditCard}>
              {sortHoursByWeekday(Object.entries(hours)).map(([day, dayHours]: [string, any]) => (
                <View key={day} style={styles.hourEditRow}>
                  <Text style={styles.dayEditText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                  <View style={styles.timeInputs}>
                    <TextInput
                      style={styles.timeInput}
                      value={dayHours.open}
                      onChangeText={(text) => setHours({
                        ...hours,
                        [day]: { ...dayHours, open: text }
                      })}
                      placeholder="08:00"
                      placeholderTextColor={COLORS.textMuted}
                    />
                    <Text style={styles.timeSeparator}>-</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={dayHours.close}
                      onChangeText={(text) => setHours({
                        ...hours,
                        [day]: { ...dayHours, close: text }
                      })}
                      placeholder="17:00"
                      placeholderTextColor={COLORS.textMuted}
                    />
                  </View>
                </View>
              ))}
              
              <View style={styles.hoursButtonRow}>
                <Pressable 
                  style={[styles.hoursButton, styles.cancelButton]}
                  onPress={() => setEditingHours(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <Pressable 
                  style={[styles.hoursButton, styles.saveHoursButton]}
                  onPress={handleSaveHours}
                >
                  <Text style={styles.saveHoursButtonText}>Save Hours</Text>
                </Pressable>
              </View>
            </View>
          ) : openingHours ? (
            <View style={styles.hoursCard}>
              {sortHoursByWeekday(Object.entries(openingHours)).map(([day, dayHours]: [string, any]) => (
                  <View key={day} style={styles.hourRow}>
                  <Text style={styles.dayText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                  <Text style={styles.hoursText}>
                    {dayHours.open === 'Closed' ? 'Closed' : `${dayHours.open} - ${dayHours.close}`}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyAccountsCard}>
              <Ionicons name="time-outline" size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No opening hours set</Text>
              <Text style={styles.emptySubtext}>Tap + to add opening hours</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable style={styles.deleteButton} onPress={handleDeleteSupplier}>
            <Ionicons name="trash" size={20} color={COLORS.error} />
            <Text style={styles.deleteButtonText}>Delete Supplier</Text>
          </Pressable>
        </View>
      </ScrollView>

      <BarcodeOverlay
        visible={barcodeOverlay.visible}
        barcode={barcodeOverlay.barcode}
        supplierName={barcodeOverlay.supplierName}
        supplierId={barcodeOverlay.supplierId}
        barcodeEncoding={barcodeOverlay.barcodeEncoding}
        onClose={() => setBarcodeOverlay({ visible: false, barcode: '', supplierName: '', supplierId: undefined, barcodeEncoding: undefined })}
      />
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
  colorHelpText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 12,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorSwatch: {
    width: 26,
    height: 26,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchSelected: {
    borderColor: COLORS.foreground,
  },
  colorCheck: {
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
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
    flexWrap: 'wrap',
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
  showBarcodeHint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginLeft: 4,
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
  accountDeleteButton: {
    padding: 6,
  },
  hoursEditCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  hourEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  dayEditText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.foreground,
    minWidth: 100,
  },
  timeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 15,
    color: COLORS.foreground,
    minWidth: 70,
    textAlign: 'center',
  },
  timeSeparator: {
    fontSize: 15,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  hoursButtonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  hoursButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  saveHoursButton: {
    backgroundColor: COLORS.primary,
  },
  saveHoursButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.background,
  },
});

