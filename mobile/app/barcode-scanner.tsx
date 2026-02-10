import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import COLORS from '../src/constants/colors';
import backendService from '../src/services/backend-api';

export default function BarcodeScannerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mode = params.mode as string || 'add';  // 'add' or 'remove'
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return <View style={styles.container}><Text>Requesting camera permission...</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-off" size={64} color={COLORS.textMuted} />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            We need camera access to scan barcodes
          </Text>
          <Pressable style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </Pressable>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const findProductByBarcode = async (barcode: string): Promise<{ id: string; name: string; unit: string } | null> => {
    const ingredients = await backendService.getIngredients();
    const list = Array.isArray(ingredients) ? ingredients : [];
    for (const ing of list) {
      if (ing.barcode === barcode) {
        return {
          id: String(ing.id),
          name: ing.name || 'Unknown',
          unit: ing.preferred_unit || (ing as any).unit || 'units',
        };
      }
      const variants = (ing as any).variants || [];
      for (const v of variants) {
        if (v.barcode === barcode) {
          return {
            id: String(ing.id),
            name: ing.name || 'Unknown',
            unit: v.unit || ing.preferred_unit || (ing as any).unit || 'units',
          };
        }
      }
    }
    return null;
  };

  const handleBarcodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned) return;

    setScanned(true);
    console.log(`📷 Barcode scanned: ${data} (${type})`);

    if (mode === 'add') {
      let product: { id: string; name: string; unit: string } | null = null;
      try {
        product = await findProductByBarcode(data);
      } catch (e) {
        console.error('Lookup failed:', e);
      }

      if (product) {
        const listId = params.list_id as string | undefined;
        const shoppingListCurrent = params.shopping_list === 'current';

        const doAddToList = () => {
          if (listId) {
            backendService
              .addShoppingListItem(listId, {
                productId: product!.id,
                quantity: 1,
                unit: product!.unit,
                notes: null,
              })
              .then(() => {
                Alert.alert('Success', 'Product added to shopping list', [
                  { text: 'Scan Another', onPress: () => setScanned(false) },
                  { text: 'Done', onPress: () => router.back() },
                ]);
              })
              .catch((err: any) => {
                Alert.alert('Error', err?.message ?? 'Failed to add to list');
                setScanned(false);
              });
          } else {
            router.replace({
              pathname: '/shopping-list-new',
              params: {
                addScannedProductId: product!.id,
                addScannedName: product!.name,
                addScannedUnit: product!.unit,
              },
            });
          }
        };

        Alert.alert(
          'Product Found',
          `${product.name}\n\nAdd to list?`,
          [
            { text: 'Cancel', onPress: () => setScanned(false) },
            { text: 'Add to List', onPress: doAddToList },
          ]
        );
      } else {
        Alert.alert(
          'Product Not Found',
          `Barcode: ${data}\n\nCreate a new ingredient with this barcode?`,
          [
            { text: 'Cancel', onPress: () => setScanned(false) },
            {
              text: 'Create Item',
              onPress: () => {
                router.push({
                  pathname: '/create-ingredient',
                  params: { scannedBarcode: data },
                });
              },
            },
          ]
        );
      }
    } else if (mode === 'remove') {
      // Remove from shopping list
      Alert.alert(
        'Remove Product',
        `Barcode: ${data}\n\nRemove this product from shopping list?`,
        [
          { text: 'Cancel', onPress: () => setScanned(false) },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => {
              console.log('✅ Removing product from shopping list:', data);
              Alert.alert('Removed', 'Product removed from shopping list', [
                { text: 'Scan Another', onPress: () => setScanned(false) },
                { text: 'Done', onPress: () => router.back() }
              ]);
            }
          }
        ]
      );
    } else if (mode === 'input') {
      // Return barcode to calling screen
      console.log('✅ Barcode scanned for input:', data);
      const returnScreen = params.returnScreen as string;
      console.log('📷 Return screen:', returnScreen);
      console.log('📷 All params:', params);
      
      Alert.alert(
        'Barcode Scanned',
        `Barcode: ${data}\n\nUse this barcode?`,
        [
          { text: 'Cancel', onPress: () => setScanned(false) },
          {
            text: 'Use Barcode',
            onPress: () => {
              console.log('📷 Navigating to:', returnScreen, 'with barcode:', data);
              console.log('📷 Preserving params:', params);
              // Navigate back to the calling screen with barcode data
              // Preserve any other params (like ingredient ID for edit mode)
              const { mode: _, returnScreen: __, ...otherParams } = params;
              router.push({
                pathname: `/${returnScreen}`,
                params: { ...otherParams, scannedBarcode: data }
              });
            }
          }
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={COLORS.background} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {mode === 'add' ? 'Scan to Add' : 'Scan to Remove'}
        </Text>
        <View style={{ width: 28 }} />
      </View>

      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr', 'code128'],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      >
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          
          <Text style={styles.instructionText}>
            {mode === 'add' 
              ? 'Position barcode within frame to add to shopping list'
              : 'Position barcode within frame to remove from list'
            }
          </Text>
        </View>
      </CameraView>

      {scanned && (
        <View style={styles.scannedOverlay}>
          <Text style={styles.scannedText}>Barcode scanned! Processing...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 20,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.foreground,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginTop: 20,
  },
  permissionButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    paddingVertical: 12,
  },
  backButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.background,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: 280,
    height: 280,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: COLORS.primary,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  instructionText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 40,
    paddingHorizontal: 40,
  },
  scannedOverlay: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: COLORS.primary,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  scannedText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
});

