import { createTamagui } from '@tamagui/core';
import { config } from '@tamagui/config/v3';
import { createInterFont } from '@tamagui/font-inter';

const interFont = createInterFont();

const tamaguiConfig = createTamagui({
  ...config,
  fonts: {
    ...config.fonts,
    body: interFont,
    heading: interFont,
  },
  themes: {
    ...config.themes,
    light: {
      ...config.themes.light,
      // Professional color scheme for F&B operations
      background: '#ffffff',
      backgroundHover: '#f8fafc',
      backgroundPress: '#f1f5f9',
      backgroundFocus: '#e2e8f0',
      color: '#0f172a',
      colorHover: '#1e293b',
      colorPress: '#334155',
      colorFocus: '#475569',
      borderColor: '#e2e8f0',
      borderColorHover: '#cbd5e1',
      borderColorPress: '#94a3b8',
      borderColorFocus: '#64748b',
      placeholderColor: '#94a3b8',
    },
    dark: {
      ...config.themes.dark,
      // Dark mode for professional use
      background: '#0f172a',
      backgroundHover: '#1e293b',
      backgroundPress: '#334155',
      backgroundFocus: '#475569',
      color: '#f8fafc',
      colorHover: '#f1f5f9',
      colorPress: '#e2e8f0',
      colorFocus: '#cbd5e1',
      borderColor: '#334155',
      borderColorHover: '#475569',
      borderColorPress: '#64748b',
      borderColorFocus: '#94a3b8',
      placeholderColor: '#64748b',
    },
  },
});

export default tamaguiConfig;

export type Conf = typeof tamaguiConfig;

declare module '@tamagui/core' {
  interface TamaguiCustomConfig extends Conf {}
}
