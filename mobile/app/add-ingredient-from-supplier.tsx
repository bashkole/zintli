import { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

type SupplierOption = {
  id: string;
  name: string;
};

type SupplierPoolProduct = {
  id: string;
  name: string;
  category?: string;
  base_unit?: string;
  barcode?: string | null;
  package_variants?: Array<{ barcode?: string }>;
  already_in_pool?: boolean;
};

const resolveOrganizationId = (user: any): string | null => {
  if (!user || typeof user !== 'object') return null;

  const direct = user.organization_id || user.organizationId || user.org_id || user?.raw?.organization_id;
  if (direct) return String(direct);

  if (Array.isArray(user.user_organizations) && user.user_organizations.length > 0) {
    const candidate = user.user_organizations[0]?.organization_id;
    if (candidate) return String(candidate);
  }

  if (Array.isArray(user?.raw?.user_organizations) && user.raw.user_organizations.length > 0) {
    const candidate = user.raw.user_organizations[0]?.organization_id;
    if (candidate) return String(candidate);
  }

  return null;
};

export default function AddIngredientFromSupplierScreen() {
  const router = useRouter();

  const [locationId, setLocationId] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [supplierMenuOpen, setSupplierMenuOpen] = useState(false);

  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [supplierProducts, setSupplierProducts] = useState<SupplierPoolProduct[]>([]);
  const [addedProductIds, setAddedProductIds] = useState<Set<string>>(new Set());
  const [addingProductIds, setAddingProductIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    initializeContext();
  }, []);

  const initializeContext = async () => {
    setLoadingSuppliers(true);
    try {
      const [currentSiteRaw, userRaw] = await Promise.all([
        AsyncStorage.getItem('currentSite'),
        AsyncStorage.getItem('user'),
      ]);

      const siteData = currentSiteRaw ? JSON.parse(currentSiteRaw) : null;
      const userData = userRaw ? JSON.parse(userRaw) : null;

      const resolvedLocationId = siteData?.id ? String(siteData.id) : null;
      const resolvedOrganizationId =
        (siteData?.organization_id ? String(siteData.organization_id) : null) ||
        resolveOrganizationId(userData);

      if (!resolvedLocationId) {
        Alert.alert('No active location', 'Please select an active location first.');
        router.back();
        return;
      }

      setLocationId(resolvedLocationId);
      setOrganizationId(resolvedOrganizationId);

      const locationSuppliers = await backendService.getLocationSuppliers(resolvedLocationId);
      const mappedSuppliers: SupplierOption[] = (Array.isArray(locationSuppliers) ? locationSuppliers : [])
        .filter((entry: any) => entry?.supplier_id && entry?.supplier_name)
        .map((entry: any) => ({
          id: String(entry.supplier_id),
          name: String(entry.supplier_name),
        }));

      setSuppliers(mappedSuppliers);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to load suppliers');
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const loadSupplierProducts = async (supplierId: string) => {
    if (!locationId) return;
    setLoadingProducts(true);
    try {
      const response = await backendService.getSupplierPoolProducts({
        supplierId,
        locationId,
        limit: 500,
      });

      const products = Array.isArray(response.items) ? response.items : [];
      setSupplierProducts(products);

      const initiallyAdded = new Set(
        products.filter((p: any) => p?.already_in_pool).map((p: any) => String(p.id))
      );
      setAddedProductIds(initiallyAdded);
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to load supplier ingredients');
      setSupplierProducts([]);
      setAddedProductIds(new Set());
    } finally {
      setLoadingProducts(false);
    }
  };

  const onSelectSupplier = (supplierId: string) => {
    setSelectedSupplierId(supplierId);
    setSupplierMenuOpen(false);
    setSearchQuery('');
    loadSupplierProducts(supplierId);
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return supplierProducts;

    return supplierProducts.filter((product) => {
      const name = (product.name || '').toLowerCase();
      const category = (product.category || '').toLowerCase();
      const barcode = (product.barcode || '').toLowerCase();
      return name.includes(query) || category.includes(query) || barcode.includes(query);
    });
  }, [supplierProducts, searchQuery]);

  const handleAddProduct = async (product: SupplierPoolProduct) => {
    if (!locationId) {
      Alert.alert('Error', 'Missing location context');
      return;
    }

    const productId = String(product.id);
    if (addedProductIds.has(productId) || addingProductIds.has(productId)) {
      return;
    }

    setAddingProductIds((prev) => new Set(prev).add(productId));
    try {
      // Do not pass organizationId from client cache; backend resolves org from location.
      await backendService.allocateProductToLocation(productId, locationId);
      setAddedProductIds((prev) => new Set(prev).add(productId));
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to add ingredient to pool');
    } finally {
      setAddingProductIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const selectedSupplierName = suppliers.find((s) => s.id === selectedSupplierId)?.name || 'Select supplier';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Add from Supplier</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.helpText}>
          Select a supplier, search ingredients, then tap Add to import into your ingredient pool.
        </Text>

        <View style={styles.dropdownWrapper}>
          <Text style={styles.label}>Supplier</Text>
          <Pressable
            style={styles.dropdownButton}
            onPress={() => setSupplierMenuOpen((prev) => !prev)}
            disabled={loadingSuppliers || suppliers.length === 0}
          >
            <Text style={styles.dropdownButtonText}>{loadingSuppliers ? 'Loading suppliers...' : selectedSupplierName}</Text>
            <Ionicons name={supplierMenuOpen ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
          </Pressable>

          {supplierMenuOpen && suppliers.length > 0 && (
            <View style={styles.dropdownMenu}>
              {suppliers.map((supplier) => (
                <Pressable
                  key={supplier.id}
                  style={styles.dropdownItem}
                  onPress={() => onSelectSupplier(supplier.id)}
                >
                  <Text style={styles.dropdownItemText}>{supplier.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {selectedSupplierId && (
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search supplier ingredients..."
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        )}

        {!selectedSupplierId ? (
          <View style={styles.emptyState}>
            <Ionicons name="business-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Choose a supplier to load ingredients.</Text>
          </View>
        ) : loadingProducts ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Loading supplier ingredients...</Text>
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No ingredients found for this supplier.</Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredProducts.map((product) => {
              const productId = String(product.id);
              const isAdded = addedProductIds.has(productId);
              const isAdding = addingProductIds.has(productId);
              const variantCount = Array.isArray(product.package_variants) ? product.package_variants.length : 0;

              return (
                <View key={productId} style={styles.productRow}>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productMeta}>
                      {(product.category || 'Uncategorized')} • {(product.base_unit || 'unit')}
                    </Text>
                    <Text style={styles.productMeta}>
                      Barcode variants: {variantCount}
                    </Text>
                  </View>

                  <Pressable
                    style={[styles.addRowButton, isAdded && styles.addRowButtonDone]}
                    onPress={() => handleAddProduct(product)}
                    disabled={isAdded || isAdding}
                  >
                    <Ionicons
                      name={isAdded ? 'checkmark' : 'add'}
                      size={16}
                      color={COLORS.background}
                    />
                    <Text style={styles.addRowButtonText}>{isAdded ? 'Added' : isAdding ? 'Adding...' : 'Add'}</Text>
                  </Pressable>
                </View>
              );
            })}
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
    fontWeight: '700',
    color: COLORS.foreground,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    gap: 14,
    paddingBottom: 80,
  },
  helpText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  dropdownWrapper: {
    position: 'relative',
    zIndex: 5,
  },
  dropdownButton: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownButtonText: {
    color: COLORS.foreground,
    fontSize: 15,
  },
  dropdownMenu: {
    marginTop: 8,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemText: {
    color: COLORS.foreground,
    fontSize: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    color: COLORS.foreground,
    fontSize: 15,
  },
  listContainer: {
    gap: 10,
  },
  productRow: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    color: COLORS.foreground,
    fontSize: 16,
    fontWeight: '700',
  },
  productMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  addRowButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addRowButtonDone: {
    backgroundColor: COLORS.success,
  },
  addRowButtonText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
});
