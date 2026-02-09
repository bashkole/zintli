// Hide splash as soon as JS loads so it never stays frozen (e.g. if React fails to mount)
import * as SplashScreen from 'expo-splash-screen';
SplashScreen.hideAsync().catch(() => {});

import 'expo-router/entry';
