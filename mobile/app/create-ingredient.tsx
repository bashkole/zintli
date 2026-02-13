import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function CreateIngredientScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const getParamValue = (value: string | string[] | undefined): string | undefined =>
    Array.isArray(value) ? value[0] : value;
  const [ingredientName, setIngredientName] = useState('');
  const [category, setCategory] = useState('');
  
  // Preferred unit (what you track in recipes)
  const [preferredUnit, setPreferredUnit] = useState('');
  
  // Equivalent conversion (e.g., 25g = 1 cup)
  const [baseQuantity, setBaseQuantity] = useState('1');
  const [equivalentQuantity, setEquivalentQuantity] = useState('');
  const [equivalentUnit, setEquivalentUnit] = useState('');
  
  // Preferred supplier - load from API
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [preferredSupplierId, setPreferredSupplierId] = useState<string | null>(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSuppliers();
    }, [])
  );

  // Handle scanned barcode from barcode scanner
  useEffect(() => {
    const scannedBarcode = getParamValue(params.scannedBarcode as string | string[] | undefined);
    const scanTarget = getParamValue(params.scanTarget as string | string[] | undefined)
      || getParamValue(params.scanMode as string | string[] | undefined);
    const hasSerializedFormState = Boolean(
      getParamValue(params.formState as string | string[] | undefined)
    );
    console.log('📷 Create ingredient - checking for scanned barcode:', scannedBarcode);
    console.log('📷 Scan target:', scanTarget);
    
    if (scannedBarcode && scannedBarcode !== 'undefined') {
      const normalizedBarcode = scannedBarcode.trim();
      if (scanTarget === 'variant') {
        console.log('📷 Received variant barcode:', normalizedBarcode);
        setVariantBarcode(normalizedBarcode);
        setShowAddVariant(true); // Auto-show variant form
      } else {
        console.log('📷 Received main barcode:', normalizedBarcode);
        setMainBarcode(normalizedBarcode);
      }

      // If we don't have serialized state to restore, clear scan params immediately.
      // When formState is present, restoreFormState will clear params after restoration.
      if (!hasSerializedFormState) {
        router.setParams({ scannedBarcode: undefined, scanMode: undefined, scanTarget: undefined });
      }
    }
  }, [params.scannedBarcode, params.scanMode, params.scanTarget, params.formState, router]);

  const loadSuppliers = async () => {
    try {
      const currentSiteRaw = await AsyncStorage.getItem('currentSite');
      const currentSite = currentSiteRaw ? JSON.parse(currentSiteRaw) : null;
      const currentLocationId = currentSite?.id ? String(currentSite.id) : null;

      if (!currentLocationId) {
        console.warn('⚠️ No active location selected. Supplier list will be empty.');
        setSuppliers([]);
        setPreferredSupplierId(null);
        return;
      }

      console.log(`📦 Loading suppliers for active location ${currentLocationId}...`);
      const locationSuppliers = await backendService.getLocationSuppliers(currentLocationId);
      console.log('✅ Loaded location suppliers:', locationSuppliers.length);

      // /locations/{id}/suppliers returns account records with supplier_id + supplier_name
      const mappedSuppliers = locationSuppliers
        .filter((entry: any) => entry?.supplier_id && entry?.supplier_name)
        .map((entry: any) => ({
          id: String(entry.supplier_id),
          name: entry.supplier_name,
          account_number: entry.account_number || '',
        }));
      
      setSuppliers(mappedSuppliers);

      // Reset selected supplier if it is not available for this active location
      if (preferredSupplierId && !mappedSuppliers.some((s: any) => s.id === preferredSupplierId)) {
        setPreferredSupplierId(null);
      }
    } catch (error) {
      console.error('❌ Failed to load suppliers:', error);
      setSuppliers([]);
      setPreferredSupplierId(null);
    }
  };
  
  // Supplier pack info
  const [packSize, setPackSize] = useState('');
  const [packUnit, setPackUnit] = useState('');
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
    const convertedQty = convertQuantity(size, packUnit || preferredUnit, preferredUnit);
    const effectiveQty = convertedQty && convertedQty > 0 ? convertedQty : size;
    return cost / effectiveQty;
  };
  
  // Nutritional values (per 100g or per serving)
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sodium, setSodium] = useState('');
  
  // Tax values
  const [taxType, setTaxType] = useState<'high' | 'low' | 'none'>('high');
  
  // Yield percentage (default 100%)
  const [yieldPercent, setYieldPercent] = useState('100');
  
  // Main ingredient barcode
  const [mainBarcode, setMainBarcode] = useState('');
  
  // Barcode variants
  const [variants, setVariants] = useState<Array<{barcode: string; size: string; price: string; preferred?: boolean}>>([]);
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [variantBarcode, setVariantBarcode] = useState('');
  const [variantSize, setVariantSize] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [hasBarcode, setHasBarcode] = useState(true);

  const serializeFormState = useCallback(() => {
    const snapshot = {
      ingredientName,
      category,
      preferredUnit,
      baseQuantity,
      equivalentQuantity,
      equivalentUnit,
      preferredSupplierId,
      packSize,
      packUnit,
      packCost,
      calories,
      protein,
      carbs,
      fat,
      fiber,
      sodium,
      taxType,
      yieldPercent,
      mainBarcode,
      variants,
      showAddVariant,
      variantBarcode,
      variantSize,
      variantPrice,
      hasBarcode,
    };
    return encodeURIComponent(JSON.stringify(snapshot));
  }, [
    ingredientName,
    category,
    preferredUnit,
    baseQuantity,
    equivalentQuantity,
    equivalentUnit,
    preferredSupplierId,
    packSize,
    packUnit,
    packCost,
    calories,
    protein,
    carbs,
    fat,
    fiber,
    sodium,
    taxType,
    yieldPercent,
    mainBarcode,
    variants,
    showAddVariant,
    variantBarcode,
    variantSize,
    variantPrice,
    hasBarcode,
  ]);

  const restoreFormState = useCallback(() => {
    const encodedState = getParamValue(params.formState as string | string[] | undefined);
    const scannedBarcode = getParamValue(params.scannedBarcode as string | string[] | undefined);
    const scanTarget = getParamValue(params.scanTarget as string | string[] | undefined)
      || getParamValue(params.scanMode as string | string[] | undefined);
    const hasIncomingScan = Boolean(scannedBarcode && scannedBarcode !== 'undefined');
    if (!encodedState || encodedState === 'undefined') {
      return;
    }

    try {
      const parsed = JSON.parse(decodeURIComponent(encodedState));
      if (typeof parsed.ingredientName === 'string') setIngredientName(parsed.ingredientName);
      if (typeof parsed.category === 'string') setCategory(parsed.category);
      if (typeof parsed.preferredUnit === 'string') setPreferredUnit(parsed.preferredUnit);
      if (typeof parsed.baseQuantity === 'string') setBaseQuantity(parsed.baseQuantity);
      if (typeof parsed.equivalentQuantity === 'string') setEquivalentQuantity(parsed.equivalentQuantity);
      if (typeof parsed.equivalentUnit === 'string') setEquivalentUnit(parsed.equivalentUnit);
      if (typeof parsed.packSize === 'string') setPackSize(parsed.packSize);
      if (typeof parsed.packUnit === 'string') setPackUnit(parsed.packUnit);
      if (typeof parsed.packCost === 'string') setPackCost(parsed.packCost);
      if (typeof parsed.calories === 'string') setCalories(parsed.calories);
      if (typeof parsed.protein === 'string') setProtein(parsed.protein);
      if (typeof parsed.carbs === 'string') setCarbs(parsed.carbs);
      if (typeof parsed.fat === 'string') setFat(parsed.fat);
      if (typeof parsed.fiber === 'string') setFiber(parsed.fiber);
      if (typeof parsed.sodium === 'string') setSodium(parsed.sodium);
      if (typeof parsed.taxType === 'string') setTaxType(parsed.taxType);
      if (typeof parsed.yieldPercent === 'string') setYieldPercent(parsed.yieldPercent);
      if (
        typeof parsed.mainBarcode === 'string' &&
        parsed.mainBarcode.trim().length > 0 &&
        !(hasIncomingScan && scanTarget !== 'variant')
      ) {
        setMainBarcode(parsed.mainBarcode);
      }
      if (Array.isArray(parsed.variants)) setVariants(parsed.variants);
      if (
        typeof parsed.variantBarcode === 'string' &&
        parsed.variantBarcode.trim().length > 0 &&
        !(hasIncomingScan && scanTarget === 'variant')
      ) {
        setVariantBarcode(parsed.variantBarcode);
      }
      if (typeof parsed.variantSize === 'string') setVariantSize(parsed.variantSize);
      if (typeof parsed.variantPrice === 'string') setVariantPrice(parsed.variantPrice);
      if (typeof parsed.showAddVariant === 'boolean' && !(hasIncomingScan && scanTarget === 'variant')) {
        setShowAddVariant(parsed.showAddVariant);
      }
      if (typeof parsed.hasBarcode === 'boolean') setHasBarcode(parsed.hasBarcode);
      setPreferredSupplierId(
        parsed.preferredSupplierId !== undefined && parsed.preferredSupplierId !== null
          ? String(parsed.preferredSupplierId)
          : null
      );
    } catch (error) {
      console.warn('⚠️ Failed to restore ingredient form state', error);
    } finally {
      router.setParams({
        formState: undefined,
        scannedBarcode: undefined,
        scanMode: undefined,
        scanTarget: undefined,
      });
    }
  }, [params.formState, params.scannedBarcode, params.scanMode, params.scanTarget, router]);

  useEffect(() => {
    restoreFormState();
  }, [restoreFormState]);

  const categories: string[] = require('../src/constants/ingredientCategories').INGREDIENT_CATEGORIES;
  const commonUnits = ['unit', 'g', 'kg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp'];
  const taxOptions = [
    { value: 'high', label: 'VAT High (21%)', rate: 21 },
    { value: 'low', label: 'VAT Low (9%)', rate: 9 },
    { value: 'none', label: 'No VAT (0%)', rate: 0 },
  ];

  const addVariant = () => {
    if (!variantBarcode.trim() || !variantSize.trim() || !variantPrice) {
      Alert.alert('Error', 'Barcode, size, and price are required');
      return;
    }

    // If this is the first variant, make it preferred by default
    const isFirstVariant = variants.length === 0;

    setVariants([...variants, {
      barcode: variantBarcode,
      size: variantSize,
      price: variantPrice,
      preferred: isFirstVariant,
    }]);
    
    setVariantBarcode('');
    setVariantSize('');
    setVariantPrice('');
    setShowAddVariant(false);
  };

  const setPreferredVariant = (index: number) => {
    setVariants(variants.map((v, i) => ({
      ...v,
      preferred: i === index,
    })));
  };

  const handleMainBarcodeScanned = (scannedBarcode: string) => {
    setMainBarcode(scannedBarcode);
  };

  const handleVariantBarcodeScanned = (scannedBarcode: string) => {
    setVariantBarcode(scannedBarcode);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const navigateToScanner = useCallback((target: 'main' | 'variant') => {
    const encodedState = serializeFormState();
    router.push({
      pathname: '/barcode-scanner',
      params: {
        mode: 'input',
        returnScreen: 'create-ingredient',
        scanTarget: target,
        formState: encodedState,
      },
    });
  }, [router, serializeFormState]);

  const handleCreate = async () => {
    if (!ingredientName.trim()) {
      Alert.alert('Validation Error', 'Ingredient name is required');
      return;
    }
    
    if (!preferredUnit) {
      Alert.alert('Validation Error', 'Preferred unit is required');
      return;
    }
    
    try {
      const ingredientData: any = {
        name: ingredientName.trim(),
        category: category || 'Other',
        preferred_unit: (preferredUnit || '').toLowerCase(),
        barcode: mainBarcode || undefined, // Add main barcode
        conversion: equivalentQuantity && equivalentUnit ? {
          base_quantity: parseFloat(baseQuantity) || 1,
          base_unit: (preferredUnit || '').toLowerCase(),
          equivalent_quantity: parseFloat(equivalentQuantity),
          equivalent_unit: (equivalentUnit || '').toLowerCase(),
        } : undefined,
        preferred_supplier_id: preferredSupplierId || undefined,
        pack_size: packSize ? parseFloat(packSize) : undefined,
        pack_unit: (packUnit || preferredUnit || '').toLowerCase() || undefined,
        cost_per_pack: packCost ? parseFloat(packCost) : undefined,
        tax_type: taxType,
        yield_percent: parseFloat(yieldPercent) || 100,
        nutritional_values: (calories || protein || carbs || fat) ? {
          calories: calories ? parseFloat(calories) : undefined,
          protein: protein ? parseFloat(protein) : undefined,
          carbs: carbs ? parseFloat(carbs) : undefined,
          fat: fat ? parseFloat(fat) : undefined,
          fiber: fiber ? parseFloat(fiber) : undefined,
          sodium: sodium ? parseFloat(sodium) : undefined,
        } : undefined,
        upc: !hasBarcode ? `UPC-${Date.now()}-${Math.floor(Math.random() * 10000)}` : undefined,
        variants: hasBarcode && Array.isArray(variants) ? variants.map(v => ({
          barcode: v.barcode,
          size: v.size,
          price: Number(parseFloat(String(v.price))) || 0,
          preferred: v.preferred || false,
        })) : undefined,
      };
      
      console.log('Creating ingredient:', ingredientData);
      
      // Save to backend service
      const result = await backendService.createIngredient(ingredientData as any);
      
      console.log('✅ Ingredient saved:', result);
      
      const taxLabel = taxOptions.find(t => t.value === taxType)?.label || 'No tax';
      let message = `"${ingredientName}"\n\nPreferred unit: ${preferredUnit}\nTax: ${taxLabel}`;
      
      if (ingredientData.conversion) {
        message += `\n\nConversion:\n  1 ${preferredUnit} = ${equivalentQuantity} ${equivalentUnit}`;
      }
      if (preferredSupplierId && packSize) {
        const unitCost = (computeDisplayedUnitCost() || 0).toFixed(2);
        const supplierName = suppliers.find(s => s.id === preferredSupplierId)?.name || '';
        message += `\n\nSupplier: ${supplierName}\n  Pack: ${packSize} ${packUnit || preferredUnit}\n  Cost: $${packCost} ($${unitCost}/${preferredUnit})`;
      }
      
      Alert.alert(
        'Ingredient Created!',
        message,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create ingredient');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>New Ingredient</Text>
        <Pressable onPress={handleCreate}>
          <Ionicons name="checkmark" size={28} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Ingredient Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Fresh Basil"
            placeholderTextColor={COLORS.textMuted}
            value={ingredientName}
            onChangeText={setIngredientName}
          />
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

        {/* Main Barcode */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Main Barcode</Text>
          <View style={styles.barcodeInputRow}>
            <TextInput
              style={styles.barcodeInput}
              placeholder="5449000000996"
              placeholderTextColor={COLORS.textPrimary}
              value={mainBarcode}
              onChangeText={setMainBarcode}
              keyboardType="numeric"
            />
            <Pressable 
              style={styles.scanButton}
              onPress={() => navigateToScanner('main')}
            >
              <Ionicons name="scan" size={20} color={COLORS.background} />
              <Text style={styles.scanButtonText}>Scan</Text>
            </Pressable>
          </View>
        </View>

        {/* Preferred Unit */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Preferred Unit * (how you track in recipes)</Text>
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

        {/* Unit Conversion */}
        <View style={styles.conversionSection}>
          <Text style={styles.sectionTitle}>Unit Conversion (optional)</Text>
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
          <Text style={styles.helpText}>
            Select a supplier from the active location. Switch active location to see a different supplier list.
          </Text>
          <View style={styles.supplierSelector}>
            {suppliers.length === 0 && (
              <Text style={styles.helpText}>No active suppliers available for this location.</Text>
            )}
            {suppliers.map((supplier) => (
              <Pressable
                key={supplier.id}
                style={[
                  styles.supplierOption,
                  preferredSupplierId === supplier.id && styles.supplierOptionActive
                ]}
                onPress={() => setPreferredSupplierId(supplier.id!)}
              >
                <Ionicons
                  name={preferredSupplierId === supplier.id ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={preferredSupplierId === supplier.id ? COLORS.primary : COLORS.textMuted}
                />
                <Text style={[
                  styles.supplierOptionText,
                  preferredSupplierId === supplier.id && styles.supplierOptionTextActive
                ]}>
                  {supplier.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Supplier Pack Info */}
        {preferredSupplierId && (
          <View style={styles.supplierSection}>
            <Text style={styles.sectionTitle}>Supplier Pack Size (optional)</Text>
            <Text style={styles.helpText}>
              How does {suppliers.find(s => s.id === preferredSupplierId)?.name} sell this? (e.g., 12 eggs per carton)
            </Text>

            <View style={styles.row}>
              <View style={[styles.inputContainer, styles.flex1]}>
                <Text style={styles.label}>Pack Size</Text>
                <TextInput
                  style={styles.input}
                  placeholder="12"
                  placeholderTextColor={COLORS.textMuted}
                  value={packSize}
                  onChangeText={setPackSize}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={[styles.inputContainer, styles.flex1]}>
                <Text style={styles.label}>Pack Unit</Text>
                <TextInput
                  style={styles.input}
                  placeholder={preferredUnit || 'units'}
                  placeholderTextColor={COLORS.textMuted}
                  value={packUnit}
                  onChangeText={(v) => setPackUnit(v.toLowerCase())}
                  autoCapitalize="none"
                />
              </View>

              <View style={[styles.inputContainer, styles.flex1]}>
                <Text style={styles.label}>Pack Cost ($)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="4.50"
                  placeholderTextColor={COLORS.textMuted}
                  value={packCost}
                  onChangeText={setPackCost}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            {packSize && packCost && (
              <View style={styles.costPreview}>
                <Ionicons name="calculator" size={16} color={COLORS.accent} />
                <Text style={styles.costPreviewText}>
                  Unit cost: ${(computeDisplayedUnitCost() || 0).toFixed(3)} per {preferredUnit}
                </Text>
              </View>
            )}
          </View>
        )}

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
                No barcode? A unique UPC will be generated for this ingredient (e.g., UPC-8472-159234)
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.helpText}>
                Add different sizes/formats with their own barcodes and prices
              </Text>
              
              {variants.map((variant, index) => (
                <View key={index} style={[
                  styles.variantCard,
                  variant.preferred && styles.variantCardPreferred
                ]}>
                  <Pressable 
                    style={styles.preferredRadio}
                    onPress={() => setPreferredVariant(index)}
                  >
                    <Ionicons 
                      name={variant.preferred ? "radio-button-on" : "radio-button-off"} 
                      size={20} 
                      color={variant.preferred ? COLORS.primary : COLORS.textMuted} 
                    />
                  </Pressable>
                  <View style={styles.variantInfo}>
                    <View style={styles.variantRow}>
                      <Ionicons name="barcode" size={16} color={COLORS.primary} />
                      <Text style={styles.variantBarcode}>{variant.barcode}</Text>
                      {variant.preferred && (
                        <View style={styles.preferredBadge}>
                          <Text style={styles.preferredText}>Preferred</Text>
                        </View>
                      )}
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
                        style={[styles.input, styles.barcodeInput]}
                        placeholder="5449000000996"
                        placeholderTextColor={COLORS.textMuted}
                        value={variantBarcode}
                        onChangeText={setVariantBarcode}
                        keyboardType="numeric"
                      />
                      <Pressable 
                        style={styles.scanButton}
                        onPress={() => navigateToScanner('variant')}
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

        {/* Nutritional Values */}
        <View style={styles.nutritionSection}>
          <Text style={styles.sectionTitle}>Nutritional Values (per 100g)</Text>
          <Text style={styles.helpText}>
            Optional - Add nutritional information for this ingredient
          </Text>
          
          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.flex1]}>
              <Text style={styles.label}>Calories (kcal)</Text>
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
                placeholder="2.0"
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
                placeholder="150"
                placeholderTextColor={COLORS.textMuted}
                value={sodium}
                onChangeText={setSodium}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        {/* Tax Settings */}
        <View style={styles.taxSection}>
          <Text style={styles.sectionTitle}>Tax (VAT)</Text>
          <Text style={styles.helpText}>
            Select applicable VAT rate for this ingredient
          </Text>
          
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

        {/* Yield Percentage */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Yield Percentage</Text>
          <Text style={styles.helpText}>
            Usable portion after waste/trim (default: 100%)
          </Text>
          <View style={styles.yieldInputRow}>
            <TextInput
              style={[styles.input, styles.yieldInput]}
              placeholder="100"
              placeholderTextColor={COLORS.textMuted}
              value={yieldPercent}
              onChangeText={setYieldPercent}
              keyboardType="decimal-pad"
            />
            <Text style={styles.yieldSuffix}>%</Text>
          </View>
        </View>

        <Pressable style={styles.saveButton} onPress={handleCreate}>
          <Text style={styles.saveButtonText}>Add Ingredient</Text>
        </Pressable>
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
  unitScrollView: {
    marginHorizontal: -4,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  unitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: -4,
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
  supplierSection: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  costPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent + '20',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  costPreviewText: {
    fontSize: 13,
    color: COLORS.foreground,
    fontWeight: '600',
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
  variantCardPreferred: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  preferredRadio: {
    marginRight: 8,
  },
  variantInfo: {
    flex: 1,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  preferredBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  preferredText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.background,
    textTransform: 'uppercase',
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
  barcodeInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  barcodeInput: {
    flex: 1,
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
  yieldInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  yieldInput: {
    flex: 1,
  },
  yieldSuffix: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
});

