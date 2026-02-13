import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl, Linking, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService from '../../src/services/backend-api';
import { navigationEmitter } from '../../src/utils/navigation';
import BarcodeDisplay from '../../src/components/BarcodeDisplay';
import BarcodeOverlay from '../../src/components/BarcodeOverlay';

export default function SuppliersScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [barcodeOverlay, setBarcodeOverlay] = useState<{
    visible: boolean;
    barcode: string;
    supplierName: string;
    supplierId?: string;
    barcodeEncoding?: string;
  }>({
    visible: false,
    barcode: '',
    supplierName: '',
    supplierId: undefined,
    barcodeEncoding: undefined,
  });

  const isValidUrl = (url: string): boolean => {
    if (!url || typeof url !== 'string') return false;
    // Check if it's a valid absolute URL (http/https) or data URI
    return /^(https?:\/\/|data:)/i.test(url) || url.startsWith('file://');
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  // Reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadSuppliers();
    }, [])
  );

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      console.log('🏪 Loading suppliers from database...');
      const backendAPIService = require('../../src/services/backend-api');
      const { AuthenticationError } = backendAPIService;
      
      const suppliersData = await backendAPIService.default.getSuppliers();
      console.log('📦 Loaded suppliers:', suppliersData?.length || 0);
      
      // If suppliers fetch failed due to auth, stop here (redirect is in progress)
      if (suppliersData.length === 0 && navigationEmitter.isRedirectingToLogin()) {
        console.log('🚪 Authentication required, stopping supplier load');
        setLoading(false);
        return;
      }
      
      // Each supplier from API now includes accounts[], accountNumber, accountsCount
      const validSuppliers = suppliersData.filter((supplier: any) => {
        if (!supplier || !supplier.id) {
          console.warn('⚠️ Skipping supplier without valid ID:', supplier);
          return false;
        }
        return true;
      });

      const parsedSuppliers = validSuppliers.map((supplier: any) => {
        const parsed = parseSupplierDescription(supplier.description || '');
        const firstAccount = Array.isArray(supplier.accounts) && supplier.accounts.length > 0 ? supplier.accounts[0] : null;
        const accountBarcode = supplier.accountNumber ?? firstAccount?.accountNumber ?? firstAccount?.account_number ?? null;
        const accountBarcodeEncoding = firstAccount?.barcode_encoding ?? firstAccount?.barcodeEncoding ?? 'CODE128';

        return {
          ...supplier,
          email: parsed.email || 'No email',
          phone: parsed.phone || 'No phone',
          address: parsed.address || 'No address',
          country: parsed.country || '',
          region: parsed.region || '',
          orderCutTime: parsed.orderCutTime || '14:00',
          notes: parsed.notes || '',
          accounts: supplier.accountsCount ?? (Array.isArray(supplier.accounts) ? supplier.accounts.length : 0),
          account_barcode: accountBarcode,
          account_barcode_encoding: accountBarcodeEncoding,
          logo: supplier.logoUri ?? supplier.logo_uri ?? null,
        };
      });
      
      setSuppliers(parsedSuppliers);
      console.log('✅ Suppliers loaded with account counts and barcodes');
      console.log('📊 Final suppliers count:', parsedSuppliers.length);
      console.log('📊 Supplier names:', parsedSuppliers.map(s => s.name));
      
      if (parsedSuppliers.length === 0) {
        console.warn('⚠️ WARNING: No suppliers to display!');
        console.warn('⚠️ Raw suppliersData length:', suppliersData?.length || 0);
        console.warn('⚠️ Raw suppliersData:', JSON.stringify(suppliersData, null, 2));
      }
    } catch (error: any) {
      // Check if it's an authentication error - if so, stop execution (redirect is handling it)
      const backendAPIService = require('../../src/services/backend-api');
      const { AuthenticationError } = backendAPIService;
      if (error instanceof AuthenticationError) {
        console.log('🚪 Authentication required, stopping supplier load');
        setLoading(false);
        return; // Stop execution, redirect is in progress
      }
      
      console.error('❌ Failed to load suppliers:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      setSuppliers([]);
    }
    setLoading(false);
  };

  // Filter suppliers by country
  const filteredSuppliers = suppliers.filter((supplier) => {
    if (selectedCountry === 'all') return true;
    return supplier.country?.toLowerCase() === selectedCountry.toLowerCase();
  });

  // Get unique countries for filter
  const availableCountries = Array.from(
    new Set(suppliers.map(s => s.country).filter(Boolean))
  ).sort();

  const parseSupplierDescription = (description: string) => {
    // Description format: "Email: x, Phone: y, Address: z, Country: c, Region: r, Order Cut Time: t, Notes: n"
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

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSuppliers();
    setRefreshing(false);
  };


  const handleEdit = (supplier: any) => {
    if (!supplier || !supplier.id) {
      console.error('❌ Cannot edit supplier: Invalid supplier data', supplier);
      Alert.alert('Error', 'Invalid supplier data. Cannot edit.');
      return;
    }
    
    console.log('📝 Editing supplier:', { id: supplier.id, name: supplier.name });
    const parsed = parseSupplierDescription(supplier.description || '');
    router.push({
      pathname: '/edit-supplier',
      params: {
        id: String(supplier.id),
        name: supplier.name,
        email: parsed.email,
        phone: parsed.phone,
        address: parsed.address,
        country: parsed.country,
        region: parsed.region,
      }
    });
  };

  const handleBarcodePress = (supplier: any) => {
    if (supplier.account_barcode) {
      setBarcodeOverlay({
        visible: true,
        barcode: supplier.account_barcode,
        supplierName: supplier.name,
        supplierId: supplier.id,
        barcodeEncoding: supplier.account_barcode_encoding ?? 'CODE128',
      });
    }
  };

  const closeBarcodeOverlay = () => {
    setBarcodeOverlay({
      visible: false,
      barcode: '',
      supplierName: '',
      supplierId: undefined,
      barcodeEncoding: undefined,
    });
  };


  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Suppliers</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/create-supplier')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </Pressable>
      </View>

      {/* Country Filter */}
      {availableCountries.length > 0 && (
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Filter by Country:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            <Pressable
              style={[
                styles.filterButton,
                selectedCountry === 'all' && styles.filterButtonActive
              ]}
              onPress={() => setSelectedCountry('all')}
            >
              <Text style={[
                styles.filterButtonText,
                selectedCountry === 'all' && styles.filterButtonTextActive
              ]}>
                All ({suppliers.length})
              </Text>
            </Pressable>
            {availableCountries.map((country) => (
              <Pressable
                key={country}
                style={[
                  styles.filterButton,
                  selectedCountry === country && styles.filterButtonActive
                ]}
                onPress={() => setSelectedCountry(country)}
              >
                <Text style={[
                  styles.filterButtonText,
                  selectedCountry === country && styles.filterButtonTextActive
                ]}>
                  {country} ({suppliers.filter(s => s.country === country).length})
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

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
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading suppliers...</Text>
          </View>
        ) : filteredSuppliers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="business-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No suppliers found</Text>
            <Text style={styles.emptySubtext}>Pull down to refresh or add a new supplier</Text>
          </View>
        ) : (
          filteredSuppliers.map((supplier) => {
          // Double-check supplier has valid ID before rendering
          if (!supplier || !supplier.id) {
            console.error('❌ Supplier without valid ID in render:', supplier);
            return null;
          }
          
          return (
          <Pressable 
            key={supplier.id || `supplier-${supplier.name}-${Math.random()}`} 
            style={styles.supplierCard}
            onPress={() => {
              if (!supplier.id) {
                Alert.alert('Error', 'Invalid supplier ID');
                return;
              }
              router.push({
                pathname: '/supplier-detail',
                params: { id: String(supplier.id), name: supplier.name || 'Supplier' }
              });
            }}
          >
            <View style={styles.supplierHeader}>
              <View style={styles.supplierIcon}>
                {supplier.logo && isValidUrl(supplier.logo) ? (
                  <Image 
                    source={{ uri: supplier.logo }} 
                    style={styles.supplierLogo}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="business" size={22} color={COLORS.primary} />
                )}
              </View>
              <View style={styles.supplierInfo}>
                <Text style={styles.supplierName} numberOfLines={1}>{supplier.name}</Text>
                {supplier.country ? (
                  <Text style={styles.contactText}>{supplier.country}</Text>
                ) : null}
              </View>
              <View style={styles.actionIcons}>
                <Pressable 
                  onPress={(e) => {
                    e.stopPropagation();
                    handleEdit(supplier);
                  }} 
                  style={styles.iconButton}
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                </Pressable>
              </View>
            </View>

            {supplier.account_barcode ? (
              <Pressable 
                onPress={() => handleBarcodePress(supplier)}
                style={styles.barcodePressable}
              >
                <BarcodeDisplay 
                  barcode={String(supplier.account_barcode)} 
                  format={(supplier.account_barcode_encoding ?? 'CODE128') as 'EAN13' | 'EAN8' | 'CODE128'}
                  width={140} 
                  height={32}
                  showText={true}
                />
                <Text style={styles.barcodeLabel}>Tap to scan at store</Text>
              </Pressable>
            ) : (
              <View style={styles.barcodeRow}>
                <Ionicons name="barcode" size={14} color={COLORS.textMuted} />
                <Text style={[styles.barcodeText, styles.barcodeTextMuted]}>No barcode</Text>
              </View>
            )}

          </Pressable>
          );
        }))}

        {!loading && filteredSuppliers.length > 0 && (
          <Text style={styles.pullHint}>Pull down to refresh</Text>
        )}
      </ScrollView>

      {/* Barcode Overlay */}
      <BarcodeOverlay
        visible={barcodeOverlay.visible}
        barcode={barcodeOverlay.barcode}
        supplierName={barcodeOverlay.supplierName}
        supplierId={barcodeOverlay.supplierId}
        barcodeEncoding={barcodeOverlay.barcodeEncoding}
        onClose={closeBarcodeOverlay}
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
    padding: 12,
    paddingBottom: 80,
  },
  supplierCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  supplierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  supplierIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  supplierLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  supplierInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  supplierName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  actionIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    padding: 6,
  },
  contactText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barcodeText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: COLORS.accent,
    fontWeight: '600',
    flex: 1,
  },
  barcodeTextMuted: {
    color: COLORS.textMuted,
  },
  barcodePressable: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  barcodeLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  supplierStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  pullHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    paddingVertical: 20,
  },
  filterContainer: {
    backgroundColor: COLORS.backgroundLight,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  filterScroll: {
    flexDirection: 'row',
  },
  filterButton: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterButtonTextActive: {
    color: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.foreground,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

