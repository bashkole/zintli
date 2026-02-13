// Root entry point for Expo in monorepo setup
// This file is required because npm workspaces hoists expo to root node_modules
// and the Android build resolves entry point from there

import { registerRootComponent } from 'expo';
import { ExpoRoot } from 'expo-router';

// Must be exported for Fast Refresh to work
export default function App() {
  const ctx = require.context('./mobile/app');
  return <ExpoRoot context={ctx} />;
}

registerRootComponent(App);
