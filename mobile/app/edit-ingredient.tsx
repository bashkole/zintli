import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

const normalizeRoleName = (value: unknown): string =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const isSuperAdminUser = (rawUser: any): boolean => {
  if (!rawUser || typeof rawUser !== 'object') return false;

  const emailCandidates = [rawUser?.email, rawUser?.raw?.email]
    .map((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
    .filter(Boolean);

  if (emailCandidates.includes('admin@zintli.app')) {
    return true;
  }

  if (rawUser?.isSuperUser === true || rawUser?.raw?.isSuperUser === true) {
    return true;
  }

  const roleCandidates: string[] = [];
  const pushRole = (value: unknown) => {
    const normalized = normalizeRoleName(value);
    if (normalized) roleCandidates.push(normalized);
  };

  pushRole(rawUser?.role?.name);
  pushRole(rawUser?.role);
  pushRole(rawUser?.raw?.role?.name);
  pushRole(rawUser?.raw?.role);

  if (Array.isArray(rawUser?.user_organizations)) {
    rawUser.user_organizations.forEach((uo: any) => {
      pushRole(uo?.role?.name);
      pushRole(uo?.role_name);
    });
  }

  return roleCandidates.includes('super_admin');
};

export default function EditIngredientScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const getParamValue = (value: string | string[] | undefined): string | undefined => {
    if (Array.isArray(value)) return value[0];
    return value;
  };
  // Backend uses UUID for ingredient id; keep as string (parseInt would break UUIDs)
  const ingredientId = getParamValue(params.id as string | string[] | undefined) ?? '';
  
  console.log('📖 Edit ingredient screen loaded with params:', params);
  console.log('📖 Ingredient ID:', ingredientId);
  
  const [ingredientName, setIngredientName] = useState('');
  const scannedMainBarcodeRef = useRef<string | null>(null);
  const [category, setCategory] = useState('');
  const [preferredUnit, setPreferredUnit] = useState('');
  const [baseQuantity, setBaseQuantity] = useState('1');
  const [equivalentQuantity, setEquivalentQuantity] = useState('');
  const [equivalentUnit, setEquivalentUnit] = useState('');
  const [packSize, setPackSize] = useState('');
  const [packCost, setPackCost] = useState('');

  const normalizeUnit = (u?: string) => (u || '').trim().toLowerCase();
  const convertQuantity = (qty: number, fromUnit?: string, toUnit?: string): number | null => {
    const fromU = normalizeUnit(fromUnit);
    const toU = normalizeUnit(toUnit);
    if (!qty || qty <= 0 || !fromU || !toU) return null;
    if (fromU === toU) return qty;

    const directMap: Record<string, number> = {
      'kg:g': 1000,
      'g:kg': 0.001,
      'l:ml': 1000,
      'ml:l': 0.001,
    };
    const factor = directMap[`${fromU}:${toU}`];
    return typeof factor === 'number' ? qty * factor : null;
  };

  const computeDisplayedUnitCost = (): number | null => {
    const size = parseFloat(packSize);
    const cost = parseFloat(packCost);
    if (!size || !cost || size <= 0) return null;
    const convertedQty = convertQuantity(size, preferredUnit, preferredUnit);
    const effectiveQty = convertedQty && convertedQty > 0 ? convertedQty : size;
    return cost / effectiveQty;
  };
  const [taxType, setTaxType] = useState<'high' | 'low' | 'none'>('high');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sodium, setSodium] = useState('');
  
  // Main ingredient barcode
  const [mainBarcode, setMainBarcode] = useState('');
  
  // Preferred supplier - load from API
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [preferredSupplierId, setPreferredSupplierId] = useState<string | null>(null);

  useEffect(() => {
    loadSuppliers();
  }, []);
  
  const loadSuppliers = async () => {
    try {
      console.log('📦 Loading suppliers from database...');
      const suppliers = await backendService.getSuppliers();
      console.log('✅ Loaded suppliers:', suppliers.length);
      
      // Map to simpler format for UI
      const mappedSuppliers = suppliers.map((supplier: any) => ({
        id: supplier.id,
        name: supplier.name,
        account_number: '', // Not available from suppliers endpoint
      }));
      
      setSuppliers(mappedSuppliers);
    } catch (error) {
      console.error('❌ Failed to load suppliers:', error);
      setSuppliers([]);
    }
  };

  // Handle scanned barcode from barcode scanner
  useEffect(() => {
    const scannedBarcode = getParamValue(params.scannedBarcode as string | string[] | undefined);
    const scanMode =
      getParamValue(params.scanMode as string | string[] | undefined) ||
      getParamValue(params.scanTarget as string | string[] | undefined);
    console.log('📷 Edit ingredient - checking for scanned barcode:', scannedBarcode);
    console.log('📷 Scan mode:', scanMode);
    console.log('📷 All params:', params);
    
    if (scannedBarcode && scannedBarcode !== 'undefined') {
      const normalizedBarcode = scannedBarcode.trim();
      if (scanMode === 'variant') {
        console.log('📷 Received variant barcode in edit mode:', normalizedBarcode);
        setVariantBarcode(normalizedBarcode);
        setShowAddVariant(true); // Auto-show variant form
      } else {
        console.log('📷 Received main barcode in edit mode:', normalizedBarcode);
        scannedMainBarcodeRef.current = normalizedBarcode;
        setMainBarcode(normalizedBarcode);
      }
      // Clear the scanned barcode from params to prevent re-triggering
      router.setParams({ scannedBarcode: undefined, scanMode: undefined });
    }
  }, [params.scannedBarcode, params.scanMode, params.scanTarget, router]);
  
  // Barcode variants
  const [variants, setVariants] = useState<Array<{barcode: string; size: string; price: string}>>([]);
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [variantBarcode, setVariantBarcode] = useState('');
  const [variantSize, setVariantSize] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [hasBarcode, setHasBarcode] = useState(true);
  const [canEditIngredientName, setCanEditIngredientName] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  
  // Loading state
  const [isLoading, setIsLoading] = useState(true);

  const categories = require('../src/constants/ingredientCategories').INGREDIENT_CATEGORIES;
  const commonUnits = ['unit', 'g', 'kg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];
  const taxOptions = [
    { value: 'high', label: 'VAT High (21%)', rate: 21 },
    { value: 'low', label: 'VAT Low (9%)', rate: 9 },
    { value: 'none', label: 'No VAT (0%)', rate: 0 },
  ];

  useEffect(() => {
    loadIngredient();
  }, []);

  useEffect(() => {
    loadEditPermissions();
  }, []);

  const loadEditPermissions = async () => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const userRaw = await AsyncStorage.default.getItem('user');
      if (!userRaw) {
        setCanEditIngredientName(false);
        setIsSuperAdmin(false);
        return;
      }

      const storedUser = JSON.parse(userRaw);
      const superAdmin = isSuperAdminUser(storedUser);
      setCanEditIngredientName(superAdmin);
      setIsSuperAdmin(superAdmin);
    } catch (error) {
      console.warn('⚠️ Failed to resolve ingredient name edit permissions:', error);
      setCanEditIngredientName(false);
      setIsSuperAdmin(false);
    }
  };

  const loadIngredient = async () => {
    console.log('📖 Loading ingredient with ID:', ingredientId);
    
    if (!ingredientId || typeof ingredientId !== 'string') {
      console.error('📖 Invalid ingredient ID!');
      Alert.alert('Error', 'Invalid ingredient ID');
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      // Use the specific getIngredient method instead of loading all ingredients
      const ingredient = await backendService.getIngredient(ingredientId);
      console.log('📖 Loaded ingredient directly:', ingredient);
      
      if (ingredient) {
        console.log('📖 Full ingredient data:', JSON.stringify(ingredient, null, 2));
        console.log('📖 Setting ingredient data...');
        
        // Basic info
        setIngredientName(ingredient.name || '');
        setCategory(ingredient.category || '');
        setPreferredUnit(ingredient.preferred_unit || '');
        setTaxType(ingredient.tax_type || 'high');
        
        // Main barcode (do not overwrite an incoming freshly scanned value)
        if (!scannedMainBarcodeRef.current) {
          setMainBarcode(ingredient.barcode || '');
          console.log('📖 Set main barcode to:', ingredient.barcode || '');
        } else {
          console.log('📖 Skipping main barcode hydrate because scanner value is already set');
        }
        
        // Unit conversion
        if (ingredient.conversion) {
          setBaseQuantity(ingredient.conversion.base_quantity.toString());
          setEquivalentQuantity(ingredient.conversion.equivalent_quantity.toString());
          setEquivalentUnit(ingredient.conversion.equivalent_unit);
          console.log('📖 Set conversion:', ingredient.conversion);
        }
        
        // Supplier info
        if (ingredient.supplier) {
          setPreferredSupplierId(ingredient.supplier.id ? String(ingredient.supplier.id) : null);
          setPackSize(ingredient.supplier.pack_size.toString());
          setPackCost(ingredient.supplier.cost_per_pack.toString());
          console.log('📖 Set supplier data:', ingredient.supplier);
        }
        
        // Nutritional values
        if (ingredient.nutritional_values) {
          setCalories(ingredient.nutritional_values.calories?.toString() || '');
          setProtein(ingredient.nutritional_values.protein?.toString() || '');
          setCarbs(ingredient.nutritional_values.carbs?.toString() || '');
          setFat(ingredient.nutritional_values.fat?.toString() || '');
          setFiber(ingredient.nutritional_values.fiber?.toString() || '');
          setSodium(ingredient.nutritional_values.sodium?.toString() || '');
          console.log('📖 Set nutritional values:', ingredient.nutritional_values);
        }
        
        // Variants
        if (ingredient.variants && ingredient.variants.length > 0) {
          setVariants(ingredient.variants.map(v => ({
            barcode: v.barcode ?? '',
            size: v.size ?? '',
            price: typeof v.price === 'number' ? String(v.price) : (v.price ?? ''),
          })));
          setHasBarcode(true);
          console.log('📖 Set variants:', ingredient.variants);
        } else if (ingredient.upc) {
          setHasBarcode(false);
          console.log('📖 Has UPC instead of barcode variants');
        }
        
        console.log('✅ All ingredient data loaded successfully');
      } else {
        console.log('📖 No ingredient found with ID:', ingredientId);
        Alert.alert('Error', 'Ingredient not found');
      }
    } catch (error) {
      console.error('📖 Error loading ingredient:', error);
      Alert.alert('Error', 'Failed to load ingredient data');
    } finally {
      setIsLoading(false);
    }
  };

  const addVariant = () => {
    if (!variantBarcode.trim() || !variantSize.trim() || !variantPrice) {
      Alert.alert('Error', 'Barcode, size, and price are required');
      return;
    }

    setVariants([...variants, {
      barcode: variantBarcode,
      size: variantSize,
      price: variantPrice,
    }]);
    
    setVariantBarcode('');
    setVariantSize('');
    setVariantPrice('');
    setShowAddVariant(false);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    console.log('💾 handleSave called');
    console.log('💾 Ingredient ID:', ingredientId);
    console.log('💾 Ingredient Name:', ingredientName);
    console.log('💾 Preferred Unit:', preferredUnit);
    console.log('💾 From Pool:', params.fromPool);
    
    if (!ingredientName.trim() || !preferredUnit) {
      Alert.alert('Validation Error', 'Name and preferred unit are required');
      return;
    }

    try {
      // Check if we're adding from pool
      const fromPool = params.fromPool === 'true';
      
      if (fromPool) {
        // Get user's current location
        const AsyncStorage = await import('@react-native-async-storage/async-storage');
        const currentSite = await AsyncStorage.default.getItem('currentSite');
        const siteData = currentSite ? JSON.parse(currentSite) : null;
        
        if (!siteData?.id) {
          Alert.alert('Error', 'No location selected. Please select a location first.');
          return;
        }

        // Get user's organization ID - try multiple paths
        const userData = await AsyncStorage.default.getItem('user');
        const user = userData ? JSON.parse(userData) : null;
        
        // Try multiple possible paths for organization ID
        let organizationId = user?.organization_id || 
                           user?.raw?.organization_id ||
                           user?.organizationId ||
                           user?.org_id;
        
        // If still not found, try to get from user_organizations array
        if (!organizationId && user?.user_organizations?.length > 0) {
          organizationId = user.user_organizations[0]?.organization_id;
        }
        if (!organizationId && user?.raw?.user_organizations?.length > 0) {
          organizationId = user.raw.user_organizations[0]?.organization_id;
        }
        
        if (!organizationId) {
          Alert.alert('Error', 'Could not determine organization. Please try again.');
          console.error('User object structure:', JSON.stringify(user, null, 2));
          return;
        }

        // Allocate product to user's location
        await backendService.allocateProductToLocation(ingredientId, siteData.id, String(organizationId));
        
        // Then update with user's supplier/price preferences
        const updateData: any = {
          preferred_supplier_id: preferredSupplierId || undefined,
          pack_size: packSize ? parseFloat(packSize) : undefined,
          pack_unit: (preferredUnit || '').toLowerCase(),
          cost_per_pack: packCost ? parseFloat(packCost) : undefined,
        };
        
        await backendService.updateIngredient(ingredientId, updateData);
        
        Alert.alert('Success', 'Ingredient added to your pool', [
          { text: 'OK', onPress: () => router.push('/(tabs)/ingredients') }
        ]);
      } else {
        // Regular update flow
        const updateData: any = {
          name: ingredientName.trim(),
          preferred_unit: (preferredUnit || '').toLowerCase(),
          barcode: mainBarcode || undefined,
        };

        if (category) updateData.category = category;
        if (equivalentQuantity && equivalentUnit) {
          updateData.conversion = {
            base_quantity: parseFloat(baseQuantity) || 1,
            base_unit: (preferredUnit || '').toLowerCase(),
            equivalent_quantity: parseFloat(equivalentQuantity),
            equivalent_unit: (equivalentUnit || '').toLowerCase(),
          };
        }

        if (preferredSupplierId || packSize || packCost) {
          const packSizeNum = parseFloat(packSize) || 0;
          const packCostNum = parseFloat(packCost) || 0;
          updateData.supplier = {
            id: preferredSupplierId || undefined,
            name: suppliers.find((s) => String(s.id) === String(preferredSupplierId))?.name || '',
            pack_size: packSizeNum,
            pack_unit: (preferredUnit || '').toLowerCase(),
            cost_per_pack: packCostNum,
            unit_cost: computeDisplayedUnitCost() || 0,
          };
        }

        updateData.tax_type = taxType;

        if (calories || protein || carbs || fat || fiber || sodium) {
          updateData.nutritional_values = {
            calories: parseFloat(calories) || 0,
            protein: parseFloat(protein) || 0,
            carbs: parseFloat(carbs) || 0,
            fat: parseFloat(fat) || 0,
            fiber: fiber ? parseFloat(fiber) : undefined,
            sodium: sodium ? parseFloat(sodium) : undefined,
          };
        }

        if (variants.length > 0) {
          updateData.variants = variants.map(v => ({
            barcode: v.barcode,
            size: v.size,
            price: parseFloat(v.price),
          }));
        }

        console.log('💾 Update data being sent:', JSON.stringify(updateData, null, 2));
        
        const result = await backendService.updateIngredient(ingredientId, updateData);
        console.log('💾 Save result:', result);
        
        Alert.alert('Success', 'Ingredient updated successfully', [
          { text: 'OK', onPress: () => router.push('/(tabs)/ingredients') }
        ]);
      }
    } catch (error: any) {
      console.error('💾 Save error:', error);
      console.error('💾 Error details:', error.message, error.stack);
      Alert.alert('Error', error.message || 'Failed to save ingredient');
    }
  };

  const handleRemoveFromPool = async () => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const currentSite = await AsyncStorage.default.getItem('currentSite');
      const siteData = currentSite ? JSON.parse(currentSite) : null;
      
      if (!siteData?.id) {
        Alert.alert('Error', 'No location selected. Please select a location first.');
        return;
      }

      await backendService.removeIngredientFromPool(ingredientId, siteData.id);
      console.log('✅ Ingredient removed from pool');
      Alert.alert('Success', 'Ingredient removed from your pool', [
        { text: 'OK', onPress: () => router.push('/(tabs)/ingredients') }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to remove ingredient from pool');
    }
  };

  const handleHardDelete = async () => {
    try {
      await backendService.deleteIngredient(ingredientId);
      console.log('✅ Ingredient permanently deleted');
      Alert.alert('Success', 'Ingredient permanently deleted', [
        { text: 'OK', onPress: () => router.push('/(tabs)/ingredients') }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to delete ingredient');
    }
  };

  const showRemoveFromPoolConfirmation = () => {
    Alert.alert(
      'Remove from Pool',
      `Remove "${ingredientName}" from your location's ingredient pool?\n\nThis ingredient will no longer appear in your lists, but other locations can still use it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: handleRemoveFromPool 
        },
      ]
    );
  };

  const showHardDeleteConfirmation = () => {
    Alert.alert(
      'Delete Permanently',
      `Permanently delete "${ingredientName}"?\n\nThis will delete the ingredient for ALL locations. This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: handleHardDelete 
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Ingredient</Text>
        <View style={styles.deleteButtonsContainer}>
          {isSuperAdmin ? (
            <>
              {/* Super Admin: Yellow trash for remove from pool */}
              <Pressable 
                onPress={showRemoveFromPoolConfirmation}
                style={styles.deleteButton}
                accessibilityLabel="Remove from pool"
              >
                <Ionicons name="trash-outline" size={24} color="#F59E0B" />
              </Pressable>
              {/* Super Admin: Red trash for hard delete */}
              <Pressable 
                onPress={showHardDeleteConfirmation}
                style={styles.deleteButton}
                accessibilityLabel="Delete permanently"
              >
                <Ionicons name="trash" size={24} color={COLORS.error} />
              </Pressable>
            </>
          ) : (
            /* Regular User: Only yellow trash for remove from pool */
            <Pressable 
              onPress={showRemoveFromPoolConfirmation}
              style={styles.deleteButton}
              accessibilityLabel="Remove from pool"
            >
              <Ionicons name="trash-outline" size={24} color="#F59E0B" />
            </Pressable>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading ingredient data...</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Ingredient Name *{canEditIngredientName ? ' (Super Admin)' : ' (Read Only)'}
          </Text>
          <TextInput
            style={[styles.input, !canEditIngredientName && styles.inputReadOnly]}
            placeholder="Fresh Basil"
            placeholderTextColor={COLORS.textMuted}
            value={ingredientName}
            onChangeText={setIngredientName}
            editable={canEditIngredientName}
          />
          <Text style={styles.helpText}>
            {canEditIngredientName
              ? 'As super admin, you can edit ingredient names.'
              : 'Name can only be edited by a super admin.'}
          </Text>
        </View>

        {/* Main Barcode */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Main Barcode</Text>
          <View style={styles.barcodeInputRow}>
            <TextInput
              style={styles.barcodeInput}
              placeholder="5449000000996"
              placeholderTextColor={COLORS.textMuted}
              value={mainBarcode}
              onChangeText={setMainBarcode}
              keyboardType="numeric"
            />
            <Pressable 
              style={styles.scanButton}
              onPress={() => {
                console.log('📷 Opening scanner for main barcode, ingredient ID:', ingredientId);
                router.push({
                  pathname: '/barcode-scanner',
                  params: { 
                    mode: 'input', 
                    returnScreen: 'edit-ingredient', 
                    id: ingredientId.toString(),
                    scanMode: 'main'
                  }
                });
              }}
            >
              <Ionicons name="scan" size={20} color={COLORS.background} />
              <Text style={styles.scanButtonText}>Scan</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {categories.map((cat: string) => (
              <Pressable
                key={cat}
                style={[
                  styles.categoryButton,
                  category === cat && styles.categoryButtonActive
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[
                  styles.categoryText,
                  category === cat && styles.categoryTextActive
                ]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Preferred Unit *</Text>
          <View style={styles.unitGrid}>
            {commonUnits.map((unit) => (
              <Pressable
                key={unit}
                style={[
                  styles.unitButton,
                  preferredUnit === unit && styles.unitButtonActive
                ]}
                onPress={() => setPreferredUnit(unit)}
              >
                <Text style={[
                  styles.unitText,
                  preferredUnit === unit && styles.unitTextActive
                ]}>
                  {unit}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.conversionSection}>
          <Text style={styles.sectionTitle}>Unit Conversion</Text>
          <Text style={styles.helpText}>
            Example: 25 grams = 1 cup OR 1 egg = 50 grams
          </Text>
          <View style={styles.conversionRow}>
            <TextInput
              style={[styles.input, styles.conversionInputSmall]}
              placeholder="1"
              placeholderTextColor={COLORS.textMuted}
              value={baseQuantity}
              onChangeText={setBaseQuantity}
              keyboardType="decimal-pad"
            />
            <Text style={styles.conversionLabel}>{preferredUnit || '...'} =</Text>
            <TextInput
              style={[styles.input, styles.conversionInput]}
              placeholder="50"
              placeholderTextColor={COLORS.textMuted}
              value={equivalentQuantity}
              onChangeText={setEquivalentQuantity}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={[styles.input, styles.conversionInput]}
              placeholder="g"
              placeholderTextColor={COLORS.textMuted}
              value={equivalentUnit}
              onChangeText={(v) => setEquivalentUnit(v.toLowerCase())}
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Preferred Supplier */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Preferred Supplier</Text>
          <Text style={styles.helpText}>Select a default supplier for this ingredient</Text>
          <View style={styles.supplierSelector}>
            {suppliers.map((supplier) => (
              <Pressable
                key={supplier.id}
                style={[
                  styles.supplierOption,
                  String(preferredSupplierId) === String(supplier.id) && styles.supplierOptionActive
                ]}
                onPress={() => setPreferredSupplierId(supplier.id ? String(supplier.id) : null)}
              >
                <Ionicons
                  name={String(preferredSupplierId) === String(supplier.id) ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={String(preferredSupplierId) === String(supplier.id) ? COLORS.primary : COLORS.textMuted}
                />
                <Text style={[
                  styles.supplierOptionText,
                  String(preferredSupplierId) === String(supplier.id) && styles.supplierOptionTextActive
                ]}>
                  {supplier.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Supplier Pack Size & Cost */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Supplier Pack Information</Text>
          <Text style={styles.helpText}>Pack size and cost from your preferred supplier</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Pack Size</Text>
              <TextInput
                style={styles.input}
                placeholder="12"
                placeholderTextColor={COLORS.textMuted}
                value={packSize}
                onChangeText={setPackSize}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Pack Cost (€)</Text>
              <TextInput
                style={styles.input}
                placeholder="24.50"
                placeholderTextColor={COLORS.textMuted}
                value={packCost}
                onChangeText={setPackCost}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {packSize && packCost && (
            <View style={styles.costCalculation}>
              <Text style={styles.costCalcLabel}>Unit Cost:</Text>
              <Text style={styles.costCalcValue}>
                €{(computeDisplayedUnitCost() || 0).toFixed(4)} / {preferredUnit}
              </Text>
            </View>
          )}
        </View>

        {/* Barcode Variants */}
        <View style={styles.variantSection}>
          <View style={styles.variantHeader}>
            <Text style={styles.sectionTitle}>Barcodes & Variants</Text>
            <Pressable 
              style={styles.toggleButton}
              onPress={() => setHasBarcode(!hasBarcode)}
            >
              <Ionicons 
                name={hasBarcode ? "barcode" : "close-circle"} 
                size={16} 
                color={hasBarcode ? COLORS.primary : COLORS.error} 
              />
              <Text style={styles.toggleButtonText}>
                {hasBarcode ? 'Has Barcode' : 'No Barcode (UPC)'}
              </Text>
            </Pressable>
          </View>
          
          {!hasBarcode ? (
            <View style={styles.upcCard}>
              <Ionicons name="information-circle" size={20} color={COLORS.accent} />
              <Text style={styles.upcText}>
                UPC will be auto-generated for this ingredient
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.helpText}>
                Different sizes/formats with their own barcodes and prices
              </Text>
              
              {variants.map((variant, index) => (
                <View key={index} style={styles.variantCard}>
                  <View style={styles.variantInfo}>
                    <View style={styles.variantRow}>
                      <Ionicons name="barcode" size={16} color={COLORS.primary} />
                      <Text style={styles.variantBarcode}>{variant.barcode}</Text>
                    </View>
                    <Text style={styles.variantDetails}>
                      {variant.size} • ${variant.price}
                    </Text>
                  </View>
                  <Pressable onPress={() => removeVariant(index)}>
                    <Ionicons name="close-circle" size={24} color={COLORS.error} />
                  </Pressable>
                </View>
              ))}
              
              {showAddVariant ? (
                <View style={styles.addVariantForm}>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Barcode *</Text>
                    <View style={styles.barcodeInputRow}>
                      <TextInput
                        style={styles.barcodeInput}
                        placeholder="5449000000996"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantBarcode}
                        onChangeText={setVariantBarcode}
                        keyboardType="numeric"
                      />
                      <Pressable 
                        style={styles.scanButton}
                        onPress={() => {
                          console.log('📷 Opening scanner for variant barcode, ingredient ID:', ingredientId);
                          router.push({
                            pathname: '/barcode-scanner',
                            params: { 
                              mode: 'input', 
                              returnScreen: 'edit-ingredient', 
                              id: ingredientId.toString(),
                              scanMode: 'variant' 
                            }
                          });
                        }}
                      >
                        <Ionicons name="scan" size={20} color={COLORS.background} />
                        <Text style={styles.scanButtonText}>Scan</Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Size *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="330ml"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantSize}
                        onChangeText={setVariantSize}
                      />
                    </View>
                    <View style={[styles.inputContainer, styles.flex1]}>
                      <Text style={styles.label}>Price *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="1.50"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantPrice}
                        onChangeText={setVariantPrice}
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>
                  <View style={styles.variantButtonRow}>
                    <Pressable style={styles.addVariantButton} onPress={addVariant}>
                      <Text style={styles.addVariantButtonText}>Add Variant</Text>
                    </Pressable>
                    <Pressable 
                      style={styles.cancelVariantButton} 
                      onPress={() => setShowAddVariant(false)}
                    >
                      <Text style={styles.cancelVariantButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable 
                  style={styles.addVariantBtn} 
                  onPress={() => setShowAddVariant(true)}
                >
                  <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.addVariantBtnText}>Add Barcode Variant</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

        <View style={styles.nutritionSection}>
          <Text style={styles.sectionTitle}>Nutritional Values (per 100g)</Text>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Calories</Text>
              <TextInput
                style={styles.input}
                placeholder="250"
                placeholderTextColor={COLORS.textMuted}
                value={calories}
                onChangeText={setCalories}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="12.5"
                placeholderTextColor={COLORS.textMuted}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="30.0"
                placeholderTextColor={COLORS.textMuted}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="8.5"
                placeholderTextColor={COLORS.textMuted}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Fiber (g)</Text>
              <TextInput
                style={styles.input}
                placeholder="2.5"
                placeholderTextColor={COLORS.textMuted}
                value={fiber}
                onChangeText={setFiber}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Sodium (mg)</Text>
              <TextInput
                style={styles.input}
                placeholder="400"
                placeholderTextColor={COLORS.textMuted}
                value={sodium}
                onChangeText={setSodium}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        <View style={styles.taxSection}>
          <Text style={styles.sectionTitle}>Tax (VAT)</Text>
          <View style={styles.taxGrid}>
            {taxOptions.map((tax) => (
              <Pressable
                key={tax.value}
                style={[
                  styles.taxButton,
                  taxType === tax.value && styles.taxButtonActive
                ]}
                onPress={() => setTaxType(tax.value as any)}
              >
                <Ionicons 
                  name={taxType === tax.value ? "radio-button-on" : "radio-button-off"} 
                  size={20} 
                  color={taxType === tax.value ? COLORS.primary : COLORS.textMuted} 
                />
                <View style={styles.taxInfo}>
                  <Text style={[
                    styles.taxLabel,
                    taxType === tax.value && styles.taxLabelActive
                  ]}>
                    {tax.label}
                  </Text>
                  <Text style={styles.taxRate}>{tax.rate}%</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </Pressable>
        </ScrollView>
      )}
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
  contentContainer: {
    padding: 24,
    paddingBottom: 80,
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 4,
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  categoryTextActive: {
    color: COLORS.background,
  },
  unitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  unitButton: {
    backgroundColor: COLORS.backgroundLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  unitText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  unitTextActive: {
    color: COLORS.background,
  },
  conversionSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  conversionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  conversionLabel: {
    fontSize: 16,
    color: COLORS.foreground,
    fontWeight: '600',
  },
  conversionInput: {
    flex: 1,
  },
  conversionInputSmall: {
    width: 60,
    textAlign: 'center',
  },
  nutritionSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxGrid: {
    gap: 8,
  },
  taxButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  taxButtonActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  taxInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  taxLabelActive: {
    color: COLORS.foreground,
  },
  taxRate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: -4,
  },
  supplierSelector: {
    gap: 8,
  },
  supplierOption: {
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
  supplierOptionActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  supplierOptionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  supplierOptionTextActive: {
    color: COLORS.foreground,
    fontWeight: '600',
  },
  variantSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  variantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  upcCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accent + '15',
    padding: 14,
    borderRadius: 8,
  },
  upcText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.foreground,
    lineHeight: 18,
  },
  variantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  variantInfo: {
    flex: 1,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  variantBarcode: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  variantDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  addVariantForm: {
    backgroundColor: COLORS.primary + '10',
    padding: 14,
    borderRadius: 8,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  variantButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addVariantButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  addVariantButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelVariantButton: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelVariantButtonText: {
    color: COLORS.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  addVariantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  addVariantBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
  },
  scanButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '600',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginLeft: 4,
  },
  costCalculation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary + '10',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
  },
  costCalcLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  costCalcValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  inputReadOnly: {
    backgroundColor: COLORS.backgroundLight + '80',
    color: COLORS.textMuted,
  },
  barcodeInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  barcodeInput: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  deleteButtonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteButton: {
    padding: 4,
  },
});

