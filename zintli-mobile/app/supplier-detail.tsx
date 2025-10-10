import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';

export default function SupplierDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierName = params.name as string;

  const supplier = {
    name: supplierName,
    email: 'orders@supplier.com',
    phone: '+1 (555) 123-4567',
    address: '123 Supplier Street, City, Country',
    order_cut_time: '14:00',
    opening_hours: {
      monday: { open: '08:00', close: '17:00' },
      tuesday: { open: '08:00', close: '17:00' },
      wednesday: { open: '08:00', close: '17:00' },
      thursday: { open: '08:00', close: '17:00' },
      friday: { open: '08:00', close: '17:00' },
      saturday: { open: '09:00', close: '13:00' },
      sunday: { open: 'Closed', close: 'Closed' },
    },
    accounts: [
      { id: 1, account_number: 'ACC-001', user: 'Admin User', site: 'Main Kitchen', active: true, barcode: '2000014829473' },
      { id: 2, account_number: 'ACC-002', user: 'John Doe', site: 'Downtown Branch', active: true, barcode: '2000024830583' },
    ],
  };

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
          params: { id: params.id, name: supplier.name }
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

        {/* Opening Hours */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Opening Hours</Text>
          <View style={styles.hoursCard}>
            {Object.entries(supplier.opening_hours).map(([day, hours]) => (
              <View key={day} style={styles.hourRow}>
                <Text style={styles.dayText}>{day.charAt(0).toUpperCase() + day.slice(1)}</Text>
                <Text style={styles.hoursText}>
                  {hours.open === 'Closed' ? 'Closed' : `${hours.open} - ${hours.close}`}
                </Text>
              </View>
            ))}
          </View>
          
          <View style={styles.infoBox}>
            <Ionicons name="time" size={18} color={COLORS.accent} />
            <Text style={styles.infoText}>
              Order cut-off time: {supplier.order_cut_time}
            </Text>
          </View>
        </View>

        {/* Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Linked Accounts ({supplier.accounts.length})</Text>
            <Pressable onPress={() => router.push({
              pathname: '/add-supplier-account',
              params: { supplierId: params.id, supplierName: supplier.name }
            })}>
              <Ionicons name="add-circle" size={24} color={COLORS.primary} />
            </Pressable>
          </View>

          {supplier.accounts.map((account) => (
            <Pressable 
              key={account.id} 
              style={styles.accountCard}
              onPress={() => router.push({
                pathname: '/manage-supplier-account',
                params: { 
                  accountId: account.id,
                  supplierId: params.id,
                  supplierName: supplier.name
                }
              })}
            >
              <View style={styles.accountHeader}>
                <Ionicons name="card" size={20} color={COLORS.primary} />
                <View style={styles.accountInfo}>
                  <Text style={styles.accountNumber}>{account.account_number}</Text>
                  <Text style={styles.accountUser}>{account.user}</Text>
                  <Text style={styles.accountSite}>{account.site}</Text>
                  {account.barcode && (
                    <View style={styles.barcodeRow}>
                      <Ionicons name="barcode" size={14} color={COLORS.accent} />
                      <Text style={styles.barcodeText}>{account.barcode}</Text>
                    </View>
                  )}
                </View>
                <View style={[styles.statusBadge, account.active && styles.statusActive]}>
                  <Text style={styles.statusText}>{account.active ? 'Active' : 'Inactive'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </Pressable>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable style={styles.deleteButton} onPress={() => {
            Alert.alert(
              'Delete Supplier',
              `Are you sure you want to delete ${supplier.name}?`,
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => router.back() }
              ]
            );
          }}>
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
  form: {
    padding: 24,
    gap: 20,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

