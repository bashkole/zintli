import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function AddIngredientEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<any>(null);

  // Handle scanned barcode from barcode scanner
  useEffect(() => {
    const barcode = params.scannedBarcode as string;
    if (barcode && barcode !== 'undefined') {
      console.log('📷 Add ingredient entry - received scanned barcode:', barcode);
      setScannedBarcode(barcode);
      lookupBarcode(barcode);
      // Clear the scanned barcode from params to prevent re-triggering
      router.setParams({ scannedBarcode: undefined });
    }
  }, [params.scannedBarcode]);

  const lookupBarcode = async (barcode: string) => {
    setLoading(true);
    try {
      console.log('🔍 Looking up barcode:', barcode);
      const result = await backendService.lookupBarcode(barcode);
      console.log('🔍 Lookup result:', result);
      setLookupResult(result);
    } catch (error: any) {
      console.error('❌ Barcode lookup failed:', error);
      Alert.alert('Error', 'Failed to lookup barcode. Please try again.');
      setLookupResult({ found: false, message: 'Lookup failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleScanBarcode = () => {
    router.push({
      pathname: '/barcode-scanner',
      params: {
        mode: 'input',
        returnScreen: 'add-ingredient-entry',
      },
    });
  };

  const handleSkipBarcode = () => {
    // Navigate to legacy create-ingredient without barcode
    router.push('/create-ingredient');
  };

  const handleAddExistingProduct = async () => {
    if (!lookupResult?.product?.id) {
      Alert.alert('Error', 'Product information is missing');
      return;
    }

    // TODO: Get location_id and organization_id from user's context
    // For now, we'll just show a success message and navigate back
    Alert.alert(
      'Product Found',
      `"${lookupResult.product.name}" is already in the global pool.\n\nWould you like to add it to your location?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add to My Location',
          onPress: async () => {
            try {
              setLoading(true);
              // Get user's current site/location from storage
              const AsyncStorage = await import('@react-native-async-storage/async-storage');
              const currentSite = await AsyncStorage.default.getItem('currentSite');
              const siteData = currentSite ? JSON.parse(currentSite) : null;
              
              if (!siteData?.id) {
                Alert.alert('Error', 'No location selected. Please select a location first.');
                return;
              }

              // TODO: Get organization_id from user context
              // For now, we'll need to fetch it or pass it through
              Alert.alert(
                'Coming Soon',
                'Adding existing products to your location will be available in the next update.'
              );
              router.back();
            } catch (error: any) {
              console.error('❌ Failed to add product to location:', error);
              Alert.alert('Error', error.message || 'Failed to add product to location');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCreateNewProduct = () => {
    // Navigate to create-ingredient with the scanned barcode pre-filled
    router.push({
      pathname: '/create-ingredient',
      params: { scannedBarcode: scannedBarcode },
    });
  };

  const handleScanAnother = () => {
    setScannedBarcode(null);
    setLookupResult(null);
    handleScanBarcode();
  };

  // If we have a lookup result, show the appropriate options
  if (lookupResult) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="close" size={28} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Barcode Scanned</Text>
          <View style={{ width: 28 }} />
        </View>

        <View style={styles.content}>
          <View style={styles.barcodeCard}>
            <Ionicons name="barcode" size={48} color={COLORS.primary} />
            <Text style={styles.barcodeText}>{scannedBarcode}</Text>
          </View>

          {lookupResult.found ? (
            <View style={styles.resultContainer}>
              <View style={styles.foundBadge}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                <Text style={styles.foundText}>Product Found in Global Pool</Text>
              </View>

              <View style={styles.productCard}>
                <Text style={styles.productName}>{lookupResult.product.name}</Text>
                <Text style={styles.productCategory}>{lookupResult.product.category}</Text>
                <Text style={styles.productUnit}>Unit: {lookupResult.product.base_unit}</Text>
                {lookupResult.product.description && (
                  <Text style={styles.productDescription}>{lookupResult.product.description}</Text>
                )}
              </View>

              <Text style={styles.infoText}>
                This product is already in the global ingredient pool. You can add it to your location or create a new ingredient with a different name.
              </Text>

              <Pressable 
                style={[styles.actionButton, styles.primaryButton]} 
                onPress={handleAddExistingProduct}
                disabled={loading}
              >
                <Ionicons name="add-circle" size={24} color={COLORS.background} />
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Adding...' : 'Add to My Location'}
                </Text>
              </Pressable>

              <Pressable 
                style={[styles.actionButton, styles.secondaryButton]} 
                onPress={handleCreateNewProduct}
                disabled={loading}
              >
                <Ionicons name="create" size={24} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>Create as New Ingredient</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.resultContainer}>
              <View style={styles.notFoundBadge}>
                <Ionicons name="search" size={20} color={COLORS.accent} />
                <Text style={styles.notFoundText}>New Barcode</Text>
              </View>

              <Text style={styles.infoText}>
                This barcode is not in our database yet. You can create a new ingredient with this barcode.
              </Text>

              <Pressable 
                style={[styles.actionButton, styles.primaryButton]} 
                onPress={handleCreateNewProduct}
                disabled={loading}
              >
                <Ionicons name="add-circle" size={24} color={COLORS.background} />
                <Text style={styles.primaryButtonText}>Create New Ingredient</Text>
              </Pressable>
            </View>
          )}

          <Pressable 
            style={styles.scanAnotherButton} 
            onPress={handleScanAnother}
            disabled={loading}
          >
            <Ionicons name="scan" size={20} color={COLORS.textSecondary} />
            <Text style={styles.scanAnotherText}>Scan Another Barcode</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Initial state - show scan or skip options
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.foreground} />
        </Pressable>
        <Text style={styles.headerTitle}>Add Ingredient</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="nutrition" size={64} color={COLORS.primary} />
          </View>
        </View>

        <Text style={styles.title}>Add a New Ingredient</Text>
        <Text style={styles.subtitle}>
          Scan a barcode to check if the ingredient already exists in our global pool, or create a new ingredient without a barcode.
        </Text>

        <Pressable 
          style={[styles.actionButton, styles.primaryButton]} 
          onPress={handleScanBarcode}
        >
          <Ionicons name="scan" size={28} color={COLORS.background} />
          <View style={styles.buttonTextContainer}>
            <Text style={styles.primaryButtonText}>Scan Barcode</Text>
            <Text style={styles.buttonSubtext}>Check if ingredient exists</Text>
          </View>
        </Pressable>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <Pressable 
          style={[styles.actionButton, styles.secondaryButton]} 
          onPress={handleSkipBarcode}
        >
          <Ionicons name="create" size={28} color={COLORS.primary} />
          <View style={styles.buttonTextContainer}>
            <Text style={styles.secondaryButtonText}>Create Without Barcode</Text>
            <Text style={styles.buttonSubtextSecondary}>Legacy ingredient creation</Text>
          </View>
        </Pressable>
      </View>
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
    padding: 24,
    gap: 20,
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 16,
  },
  buttonTextContainer: {
    alignItems: 'flex-start',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.background,
  },
  secondaryButton: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  buttonSubtext: {
    fontSize: 13,
    color: COLORS.background,
    opacity: 0.8,
    marginTop: 2,
  },
  buttonSubtextSecondary: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  // Lookup result styles
  barcodeCard: {
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  barcodeText: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.foreground,
    marginTop: 12,
    fontFamily: 'monospace',
  },
  resultContainer: {
    gap: 16,
  },
  foundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.success + '15',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  foundText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.success,
  },
  notFoundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent + '15',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  notFoundText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.accent,
  },
  productCard: {
    backgroundColor: COLORS.backgroundLight,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  productName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  productCategory: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  productUnit: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  productDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
    lineHeight: 20,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  scanAnotherButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  scanAnotherText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});