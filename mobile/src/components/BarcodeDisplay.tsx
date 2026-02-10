import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Barcode } from 'expo-barcode-generator';
import COLORS from '../constants/colors';

interface BarcodeDisplayProps {
  barcode: string;
  width?: number;
  height?: number;
  showText?: boolean;
}

/**
 * Code 128 Barcode Display for account numbers (expo-barcode-generator / JsBarcode).
 * Encodes the exact account string; no padding or format conversion.
 */
export default function BarcodeDisplay({
  barcode,
  width = 200,
  height = 60,
  showText = true,
}: BarcodeDisplayProps) {
  const value = (barcode ?? '').trim();
  if (!value) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No barcode value</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { minWidth: width, minHeight: height }]}>
      <Barcode
        value={value}
        options={{
          format: 'CODE128',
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
