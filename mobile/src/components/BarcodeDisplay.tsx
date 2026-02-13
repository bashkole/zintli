import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Barcode } from 'expo-barcode-generator';
import COLORS from '../constants/colors';
import { accountNumberToEAN13 } from '../utils/barcodeGenerator';
import type { BarcodeEncoding } from '../utils/barcodeGenerator';

interface BarcodeDisplayProps {
  barcode: string;
  format?: BarcodeEncoding;
  width?: number;
  height?: number;
  showText?: boolean;
}

/**
 * Renders a barcode using the given encoding (CODE128, EAN13, EAN8).
 * For EAN13, pads numeric input to 13 digits when needed.
 */
export default function BarcodeDisplay({
  barcode,
  format = 'CODE128',
  width = 200,
  height = 60,
  showText = true,
}: BarcodeDisplayProps) {
  const raw = (barcode ?? '').trim();
  if (!raw) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No barcode value</Text>
      </View>
    );
  }

  let value = raw;
  let displayFormat: 'CODE128' | 'EAN13' | 'EAN8' = format;

  if (format === 'EAN13') {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length === 13) {
      value = raw;
    } else {
      const encoded = digitsOnly.length >= 1 && digitsOnly.length <= 12
        ? accountNumberToEAN13(digitsOnly)
        : null;
      if (encoded) value = encoded;
      else displayFormat = 'CODE128';
    }
  }

  if (format === 'EAN8') {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length >= 7 && digitsOnly.length <= 8) value = digitsOnly.slice(0, 8);
    else displayFormat = 'CODE128';
  }

  return (
    <View style={[styles.container, { minWidth: width, minHeight: height }]}>
      <Barcode
        value={value}
        options={{
          format: displayFormat,
          width: 2,
          height: Math.min(height, 80),
          displayValue: showText,
          marginTop: 4,
          marginBottom: 4,
          marginLeft: 8,
          marginRight: 8,
          lineColor: '#000000',
          background: '#ffffff',
          fontSize: showText ? 12 : 0,
          textMargin: 2,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
  },
});
