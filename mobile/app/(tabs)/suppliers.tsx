import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl, Linking, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService from '../../src/services/backend-api';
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
  }>({
    visible: false,
    barcode: '',
    supplierName: '',
  });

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
      const suppliersData = await backendAPIService.default.getSuppliers();
      console.log('📦 Loaded suppliers:', suppliersData?.length || 0);
      
      // Load supplier accounts for barcode display
      const accountsData = await backendAPIService.default.getSupplierAccounts();
      console.log('📋 Loaded accounts:', accountsData?.length || 0);
      console.log('📋 Account data:', accountsData);
      
      // Filter out suppliers without valid IDs and parse description field
      const validSuppliers = suppliersData.filter((supplier: any) => {
        if (!supplier || !supplier.id) {
          console.warn('⚠️ Skipping supplier without valid ID:', supplier);
          return false;
        }
        return true;
      });
      
      const parsedSuppliers = validSuppliers.map((supplier: any) => {
        const parsed = parseSupplierDescription(supplier.description || '');
        
        // Find account barcode for this supplier
        // FIXED: API returns 'supermarket' not 'supermarket_id'
        const supplierAccount = accountsData?.find((account: any) => account.supermarket === supplier.id);
        console.log(`🔍 Looking for supplier ${supplier.id} in accounts:`, accountsData?.map((a: any) => ({ id: a.supermarket, barcode: a.account_barcode })));
        console.log(`🔍 Supplier ${supplier.id} (${supplier.name}):`, {
          accounts_count: supplier.accounts_count,
          found_account: supplierAccount,
          barcode: supplierAccount?.account_barcode,
          account_number: supplierAccount?.account_number,
          final_barcode: supplierAccount?.account_barcode || supplierAccount?.account_number
        });
        
        return {
          ...supplier,
          email: parsed.email || 'No email',
          phone: parsed.phone || 'No phone',
          address: parsed.address || 'No address',
          country: parsed.country || '',
          region: parsed.region || '',
          orderCutTime: parsed.orderCutTime || '14:00',
          notes: parsed.notes || '',
          accounts: supplier.accounts_count || 0,
          account_barcode: supplierAccount?.account_barcode || null, // Display the actual barcode
          logo: supplier.logo_uri || null, // Include logo from database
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
    } catch (error) {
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
      });
    }
  };

  const closeBarcodeOverlay = () => {
    setBarcodeOverlay({
      visible: false,
      barcode: '',
      supplierName: '',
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {filteredSuppliers.map((supplier) => {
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
                {supplier.logo ? (
                  <Image 
                    source={{ uri: supplier.logo }} 
                    style={styles.supplierLogo}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="business" size={28} color={COLORS.primary} />
                )}
              </View>
              <View style={styles.supplierInfo}>
                <Text style={styles.supplierName}>{supplier.name}</Text>
                {supplier.country && (
                  <View style={styles.contactRow}>
                    <Ionicons name="location" size={14} color={COLORS.textMuted} />
                    <Text style={styles.contactText}>{supplier.country}</Text>
                  </View>
                )}
              </View>
              <View style={styles.actionIcons}>
                {/* Only Edit button - card is clickable to view details */}
                <Pressable 
                  onPress={(e) => {
                    e.stopPropagation(); // Prevent card navigation
                    handleEdit(supplier);
                  }} 
                  style={styles.iconButton}
                >
                  <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                </Pressable>
              </View>
            </View>

            {/* Stats section removed - only show barcode */}

            {/* Barcode Display */}
            <View style={styles.barcodeSection}>
              {supplier.account_barcode ? (
                <Pressable 
                  onPress={() => handleBarcodePress(supplier)}
                  style={styles.barcodePressable}
                >
                  <BarcodeDisplay 
                    barcode={supplier.account_barcode} 
                    width={180} 
                    height={40}
                    showText={true}
                  />
                  <Text style={styles.barcodeLabel}>Tap to scan at store</Text>
                </Pressable>
              ) : (
                <>
                  <View style={styles.barcodeContainer}>
                    <Ionicons name="barcode" size={16} color={COLORS.textMuted} />
                    <Text style={[styles.barcodeText, { color: COLORS.textMuted }]}>No barcode</Text>
                  </View>
                  <Text style={styles.barcodeLabel}>Add account to generate</Text>
                </>
              )}
            </View>

          </Pressable>
          );
        })}

        <Text style={styles.pullHint}>Pull down to refresh</Text>
      </ScrollView>

      {/* Barcode Overlay */}
      <BarcodeOverlay
        visible={barcodeOverlay.visible}
        barcode={barcodeOverlay.barcode}
        supplierName={barcodeOverlay.supplierName}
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
    padding: 16,
  },
  supplierCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  supplierHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  supplierIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  supplierLogo: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  supplierInfo: {
    flex: 1,
    gap: 4,
  },
  supplierName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  actionIcons: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  iconButton: {
    padding: 8,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  manageButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 4,
  },
  addressText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  barcodeText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: COLORS.accent,
    fontWeight: '600',
  },
  barcodeSection: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
    alignItems: 'center',
  },
  barcodePressable: {
    alignItems: 'center',
    width: '100%',
  },
  barcodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  barcodeLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: 'center',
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
});

