import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { generateEAN13, accountNumberToEAN13 } from '../utils/barcodeGenerator';
import BarcodeDisplay from './BarcodeDisplay';

interface BarcodeOverlayProps {
  visible: boolean;
  barcode: string;
  supplierName: string;
  supplierId?: string | number;
  onClose: () => void;
}

function uuidToCode(id: string | number | undefined): number {
  const s = id != null ? String(id) : '';
  if (!s) return 0;
  const hex = s.replace(/-/g, '').slice(0, 8);
  const n = parseInt(hex, 16);
  return Number.isNaN(n) ? 0 : n % 1000;
}

export default function BarcodeOverlay({
  visible,
  barcode,
  supplierName,
  supplierId,
  onClose,
}: BarcodeOverlayProps) {
  const rawBarcode = (barcode || '').trim();
  const digitsOnly = rawBarcode.replace(/\D/g, '');
  const isEan13 = digitsOnly.length === 13;
  const accountNumeric = digitsOnly.length >= 1 && digitsOnly.length <= 12;
  const fromAccountNumber = accountNumeric ? accountNumberToEAN13(digitsOnly) : null;
  const displayBarcode = isEan13
    ? digitsOnly
    : fromAccountNumber ?? (rawBarcode ? generateEAN13(rawBarcode, uuidToCode(supplierId)) : '');
  const displayNumber = isEan13 ? digitsOnly : (fromAccountNumber ? digitsOnly : displayBarcode);
  const showBarcode = displayBarcode.length === 13;

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color="#000000" />
          </Pressable>
          <Text style={styles.headerTitle}>Scan at Store</Text>
          <View style={{ width: 28 }} />
        </View>

        <View style={styles.barcodeContainer}>
          <Text style={styles.supplierName}>{supplierName}</Text>

          <View style={styles.barcodeWrapper}>
            {showBarcode ? (
              <View style={styles.barcodeSurface} collapsable={false}>
                <BarcodeDisplay
                  barcode={displayBarcode}
                  width={280}
                  height={100}
                  showText={false}
                />
                <Text style={styles.barcodeNumber}>{displayNumber}</Text>
              </View>
            ) : (
              <>
                <Text style={styles.barcodeNumber}>{rawBarcode || '—'}</Text>
                <Text style={styles.instructionText}>Account / reference number</Text>
              </>
            )}
          </View>

          <Text style={styles.instructionText}>
            Show this to the cashier for scanning
          </Text>
        </View>

        <View style={styles.footer}>
          <Pressable style={styles.closeButtonLarge} onPress={onClose}>
            <Ionicons name="close-circle" size={24} color="#000000" />
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
  },
  barcodeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  supplierName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 40,
    textAlign: 'center',
  },
  barcodeWrapper: {
    backgroundColor: '#F0F0F0',
    padding: 24,
    borderRadius: 12,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 30,
    overflow: 'visible',
  },
  barcodeSurface: {
    minWidth: 280,
    minHeight: 140,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    elevation: 2,
    zIndex: 10,
  },
  barcodeNumber: {
    fontSize: 18,
    fontFamily: 'monospace',
    color: '#000000',
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  closeButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
});
