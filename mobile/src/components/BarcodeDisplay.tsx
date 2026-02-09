import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import COLORS from '../constants/colors';

interface BarcodeDisplayProps {
  barcode: string;
  width?: number;
  height?: number;
  showText?: boolean;
}

/**
 * EAN-13 Barcode Display Component
 * Renders a visual barcode with black and white bars
 */
export default function BarcodeDisplay({ 
  barcode, 
  width = 200, 
  height = 60, 
  showText = true 
}: BarcodeDisplayProps) {
  if (!barcode || barcode.length !== 13) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Invalid barcode format</Text>
      </View>
    );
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

  // Generate bars
  const bars: Array<{ x: number; width: number; height: number }> = [];
  let currentX = 0;
  const barWidth = 2;

  // Start guard
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;

  // Left-hand digits (6 digits)
  for (let i = 1; i <= 6; i++) {
    const digit = parseInt(barcode[i]);
    const pattern = leftPattern[i - 1] === 'L' ? patterns.L[digit] : patterns.G[digit];
    
    for (let j = 0; j < pattern.length; j++) {
      const isBar = pattern[j] === '1';
      if (isBar) {
        bars.push({ x: currentX, width: barWidth, height: height });
      }
      currentX += barWidth;
    }
  }

  // Center guard
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;

  // Right-hand digits (6 digits)
  for (let i = 7; i <= 12; i++) {
    const digit = parseInt(barcode[i]);
    const pattern = patterns.R[digit];
    
    for (let j = 0; j < pattern.length; j++) {
      const isBar = pattern[j] === '1';
      if (isBar) {
        bars.push({ x: currentX, width: barWidth, height: height });
      }
      currentX += barWidth;
    }
  }

  // End guard
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });
  currentX += barWidth;
  bars.push({ x: currentX, width: barWidth, height: height });

  return (
    <View style={[styles.container, { minWidth: width, minHeight: height }]}>
      <Svg width={currentX} height={height} viewBox={`0 0 ${currentX} ${height}`} style={styles.svg}>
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
      {showText && (
        <Text style={styles.barcodeText}>{barcode}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  barcodeText: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: COLORS.foreground,
    marginTop: 4,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
  },
});
