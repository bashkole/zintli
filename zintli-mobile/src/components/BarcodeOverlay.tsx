import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Rect } from 'react-native-svg';
import COLORS from '../constants/colors';

interface BarcodeOverlayProps {
  visible: boolean;
  barcode: string;
  supplierName: string;
  onClose: () => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

/**
 * Full-screen barcode overlay for easy scanning
 * High contrast white background with black barcode
 */
export default function BarcodeOverlay({ 
  visible, 
  barcode, 
  supplierName, 
  onClose 
}: BarcodeOverlayProps) {
  if (!barcode || barcode.length !== 13) {
    return null;
  }

  // EAN-13 encoding patterns
  const patterns = {
    L: ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'],
    G: ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'],
    R: ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
  };

  // Get the first digit to determine left-hand patterns
  const firstDigit = parseInt(barcode[0]);
  const leftPatterns = [
    'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
  ];
  const leftPattern = leftPatterns[firstDigit];

  // Generate bars with larger size for overlay
  const bars: Array<{ x: number; width: number; height: number }> = [];
  let currentX = 0;
  const barWidth = 4; // Larger bars for better scanning
  const barcodeHeight = 120; // Taller barcode

  // Start guard
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;

  // Left-hand digits (6 digits)
  for (let i = 1; i <= 6; i++) {
    const digit = parseInt(barcode[i]);
    const pattern = leftPattern[i - 1] === 'L' ? patterns.L[digit] : patterns.G[digit];
    
    for (let j = 0; j < pattern.length; j++) {
      const isBar = pattern[j] === '1';
      if (isBar) {
        bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
      }
      currentX += barWidth;
    }
  }

  // Center guard
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;

  // Right-hand digits (6 digits)
  for (let i = 7; i <= 12; i++) {
    const digit = parseInt(barcode[i]);
    const pattern = patterns.R[digit];
    
    for (let j = 0; j < pattern.length; j++) {
      const isBar = pattern[j] === '1';
      if (isBar) {
        bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
      }
      currentX += barWidth;
    }
  }

  // End guard
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: barcodeHeight });

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={COLORS.foreground} />
          </Pressable>
          <Text style={styles.headerTitle}>Scan at Store</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Barcode Display */}
        <View style={styles.barcodeContainer}>
          <Text style={styles.supplierName}>{supplierName}</Text>
          
          <View style={styles.barcodeWrapper}>
            <Svg width={currentX} height={barcodeHeight} viewBox={`0 0 ${currentX} ${barcodeHeight}`}>
              {bars.map((bar, index) => (
                <Rect
                  key={index}
                  x={bar.x}
                  y={0}
                  width={bar.width}
                  height={bar.height}
                  fill="#000000"
                />
              ))}
            </Svg>
          </View>
          
          <Text style={styles.barcodeNumber}>{barcode}</Text>
          <Text style={styles.instructionText}>
            Show this barcode to the cashier for scanning
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Pressable style={styles.closeButtonLarge} onPress={onClose}>
            <Ionicons name="close-circle" size={24} color={COLORS.foreground} />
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
    color: COLORS.foreground,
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
    color: COLORS.foreground,
    marginBottom: 40,
    textAlign: 'center',
  },
  barcodeWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 30,
  },
  barcodeNumber: {
    fontSize: 18,
    fontFamily: 'monospace',
    color: COLORS.foreground,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 16,
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.backgroundLight,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
});
