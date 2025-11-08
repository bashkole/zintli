import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { generateEAN13 } from '../src/utils/barcodeGenerator';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function AddSupplierAccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const supplierId = params.supplierId as string;
  const supplierName = params.supplierName as string;

  const [accountNumber, setAccountNumber] = useState('');
  const [sites, setSites] = useState<any[]>([]);
  const [sitesLoading, setSitesLoading] = useState(true);
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);
  const [creditLimit, setCreditLimit] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');

  useEffect(() => {
    loadSites();
  }, []);


  const loadSites = async () => {
    setSitesLoading(true);
    try {
      console.log('📍 Loading sites from database...');
      const sitesData = await backendService.getSites();
      console.log('📦 Loaded sites:', sitesData?.length || 0);
      setSites(Array.isArray(sitesData) ? sitesData : []);
      
      // Auto-select first site if available
      if (sitesData && sitesData.length > 0) {
        setSelectedSiteId(sitesData[0].id);
      }
    } catch (error) {
      console.error('Failed to load sites:', error);
      setSites([]);
    } finally {
      setSitesLoading(false);
    }
  };

  const generateAccountBarcode = (accountNumber: string, supplierId: any): string => {
    // Generate EAN-13 barcode for account
    // Format: 200 (supplier prefix) + supplier_id (3 digits) + account number hash (6 digits) + checksum
    const supplierCode = String(supplierId).padStart(3, '0');
    const accountHash = accountNumber.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const accountCode = String(accountHash).padStart(6, '0').slice(-6);
    const baseCode = `200${supplierCode}${accountCode}`;
    
    // Calculate EAN-13 checksum
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(baseCode[i]);
      sum += (i % 2 === 0) ? digit : digit * 3;
    }
    const checksum = (10 - (sum % 10)) % 10;
    
    return baseCode + checksum;
  };

  const handleCreate = async () => {
    if (!accountNumber.trim() || !selectedSiteId) {
      Alert.alert('Validation Error', 'Account number and site are required');
      return;
    }

    // The account number IS the barcode - no need to generate a random one
    const accountBarcode = accountNumber;

    const accountData = {
      supermarket: String(supplierId),
      account_number: accountNumber,
      account_barcode: accountBarcode,
      site: selectedSiteId, // Send site ID instead of site_name
      credit_limit: parseFloat(creditLimit || '0'),
      payment_terms: paymentTerms,
      is_active: true,
    };

    console.log('Creating supplier account:', accountData);
    console.log('📷 Account barcode generated:', accountBarcode);

    try {
      const result = await backendService.createSupplierAccount(accountData);
      console.log('✅ Account created:', result);
      
        Alert.alert(
        'Account Created!',
        `Account ${accountNumber} has been linked to ${supplierName}\n\nBarcode: ${accountBarcode}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      console.error('❌ Failed to create supplier account:', error);
      Alert.alert('Error', error.message || 'Failed to create supplier account');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>New Account</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          <View style={styles.supplierCard}>
            <Ionicons name="business" size={24} color={COLORS.primary} />
            <View>
              <Text style={styles.supplierLabel}>Supplier</Text>
              <Text style={styles.supplierName}>{supplierName}</Text>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Account Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="ACC-12345"
              placeholderTextColor={COLORS.textMuted}
              value={accountNumber}
              onChangeText={setAccountNumber}
            />
          </View>


          <View style={styles.inputContainer}>
            <Text style={styles.label}>Linked Site *</Text>
            {sitesLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading sites...</Text>
              </View>
            ) : sites.length === 0 ? (
              <View style={styles.errorContainer}>
                <Ionicons name="warning" size={20} color={COLORS.error} />
                <Text style={styles.errorText}>No sites available. Please create a site first.</Text>
              </View>
            ) : (
              <View style={styles.selector}>
                {sites.map((site) => (
                  <Pressable
                    key={site.id}
                    style={[
                      styles.option,
                      selectedSiteId === site.id && styles.optionActive
                    ]}
                    onPress={() => setSelectedSiteId(site.id)}
                  >
                    <Ionicons 
                      name={selectedSiteId === site.id ? "radio-button-on" : "radio-button-off"} 
                      size={20} 
                      color={selectedSiteId === site.id ? COLORS.primary : COLORS.textMuted} 
                    />
                    <Text style={[
                      styles.optionText,
                      selectedSiteId === site.id && styles.optionTextActive
                    ]}>
                      {site.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Credit Limit ($)</Text>
            <TextInput
              style={styles.input}
              placeholder="5000.00"
              placeholderTextColor={COLORS.textMuted}
              value={creditLimit}
              onChangeText={setCreditLimit}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Payment Terms</Text>
            <TextInput
              style={styles.input}
              placeholder="Net 30, Net 60, etc."
              placeholderTextColor={COLORS.textMuted}
              value={paymentTerms}
              onChangeText={setPaymentTerms}
            />
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color={COLORS.accent} />
            <Text style={styles.infoText}>
              Supplier accounts are linked to sites within your organization. All users in the organization can access these accounts.
            </Text>
          </View>

          <Pressable style={styles.createButton} onPress={handleCreate}>
            <Text style={styles.createButtonText}>Create Account</Text>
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
  content: {
    flex: 1,
  },
  form: {
    padding: 24,
    gap: 20,
  },
  supplierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.primary + '15',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  supplierLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  supplierName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 2,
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
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  selector: {
    gap: 8,
  },
  option: {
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
  optionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  optionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  optionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accent + '15',
    padding: 14,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  loadingContainer: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#DC2626',
  },
});

