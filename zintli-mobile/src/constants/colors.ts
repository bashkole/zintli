/**
 * Zintli Brand Colors
 * Consistent color palette across the entire app
 */

export const COLORS = {
  // Primary brand colors
  background: '#232323',      // Main background
  foreground: '#FFFDDE',      // Text and light elements
  primary: '#89CB99',         // Main brand color (green)
  accent: '#F0D653',          // Accent color (yellow)
  
  // Derived colors
  backgroundLight: '#2a2a2a',
  backgroundDark: '#1a1a1a',
  
  foregroundDark: '#e8e6c7',
  foregroundLight: '#fffef5',
  
  primaryDark: '#6fa880',
  primaryLight: '#a1ddb2',
  
  accentDark: '#d9be3a',
  accentLight: '#f5e26c',
  
  // Semantic colors
  success: '#89CB99',
  warning: '#F0D653',
  error: '#ef4444',
  info: '#3b82f6',
  
  // UI colors
  border: '#3a3a3a',
  borderLight: '#4a4a4a',
  
  // Text variations
  textPrimary: '#FFFDDE',
  textSecondary: '#e8e6c7',
  textMuted: '#a8a698',
  textDisabled: '#6a6a6a',
  
  // Dark mode (inverted)
  darkMode: {
    background: '#FFFDDE',
    foreground: '#232323',
    primary: '#89CB99',
    accent: '#F0D653',
    textPrimary: '#232323',
    textSecondary: '#3a3a3a',
    border: '#e8e6c7',
  },
} as const;

export type ColorKey = keyof typeof COLORS;

export default COLORS;

