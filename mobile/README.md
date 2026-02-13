# Zintli Mobile App

Professional Recipe & Menu Engineering System - Mobile Application

## Overview

Zintli Mobile is a React Native + Expo application for restaurant and kitchen management, featuring AI-powered product scraping, nutritional analysis, and cost management.

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI
- iOS Simulator (Mac only) or Android Studio
- Docker (for backend services)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your values:

```bash
cp .env.example .env
```

Edit `.env` and set:
- `FASTAPI_BASE_URL`: Backend API URL (default: https://zintli.app). For local: http://YOUR_IP:8018

### 3. Start Backend Services

Make sure Docker containers are running:

```bash
cd ..
docker-compose ps
# Should show all services as "Up"
```

### 4. Start Expo Development Server

```bash
npm start
```

This will open Expo Dev Tools in your browser. From there you can:
- Press `i` to open iOS Simulator
- Press `a` to open Android Emulator
- Scan QR code with Expo Go app on your phone

## Project Structure

```
zintli-mobile/
├── app/                    # Expo Router pages
│   ├── _layout.tsx        # Root layout with providers
│   ├── (auth)/            # Authentication screens
│   └── (tabs)/            # Main app tabs
│
├── src/
│   ├── components/        # Reusable UI components
│   ├── config/            # Configuration files
│   │   └── api.ts         # API endpoints and settings
│   ├── hooks/             # Custom React hooks
│   ├── services/          # API services
│   │   └── api.ts         # API client with retry logic
│   ├── stores/            # State management (Zustand)
│   │   └── auth.tsx       # Authentication store
│   ├── types/             # TypeScript type definitions
│   └── utils/             # Utility functions
│
├── assets/                # Images, fonts, icons
├── .env                   # Environment variables
├── app.json               # Expo configuration
├── package.json           # Dependencies
└── tsconfig.json          # TypeScript configuration
```

## Available Scripts

```bash
# Start development server
npm start

# Start on specific platform
npm run android
npm run ios
npm run web

# Build for store upload (interactive menu)
./build-app.sh              # Menu: Android APK, Android AAB, iOS (EAS)
# Or individual: npm run build:android:apk | build:android:aab | build:ios

# Testing
npm test
npm run test:watch
npm run test:coverage

# Linting
npm run lint
npm run lint:fix

# Type checking
npm run type-check
```

## Features

### Current Features
- ✅ Authentication (login, logout, token management)
- ✅ Recipe browsing and management
- ✅ Food/ingredient management
- ✅ Shopping list creation
- ✅ Offline data caching
- ✅ Multi-tenant support (spaces)

### Planned Features (AI-Powered)
- 🚧 AI product scraping from supplier websites
- 🚧 Automatic nutritional analysis
- 🚧 Cost analysis and profit margin calculation
- 🚧 Yield management
- 🚧 Voice input for kitchen environments
- 🚧 Barcode scanning
- 🚧 Invoice photo capture and parsing

## API Configuration

The app connects to the FastAPI backend only (Django/Express removed).

### FastAPI Backend (port 8018)
- User authentication, users, roles, locations (sites)
- Ingredients, recipes, shopping lists, suppliers, orders
- Reports, dashboard, settings
- AI product scraping, cost analysis, analytics

## Development

### Running on Physical Device

1. Install Expo Go app on your device:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Make sure your device and computer are on the same WiFi network

3. Update `.env` with your computer's local IP: `FASTAPI_BASE_URL=http://192.168.1.XXX:8018`

4. Start Expo and scan the QR code with Expo Go

### Debugging

```bash
# View logs
npx expo start --dev-client

# Clear cache
npx expo start -c

# View network requests
# Enable "Debug Remote JS" in Expo menu
```

### TypeScript

The project uses TypeScript for type safety. Run type checking:

```bash
npm run type-check
```

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `FASTAPI_BASE_URL` | Backend API URL | https://zintli.app | Yes |
| `NODE_ENV` | Environment | development | Yes |
| `ENABLE_AI_SCRAPING` | Enable AI features | false | No |
| `ENABLE_OFFLINE_MODE` | Enable offline mode | true | No |
| `ENABLE_ANALYTICS` | Enable analytics | false | No |

## Troubleshooting

### "Unable to connect to backend"
- Check if Docker containers are running: `docker-compose ps`
- Verify backend URL in `.env`
- If on physical device, use your computer's IP instead of localhost

### "Metro bundler error"
- Clear cache: `npx expo start -c`
- Delete node_modules and reinstall: `rm -rf node_modules && npm install`

### "Module not found"
- Make sure all dependencies are installed: `npm install`
- Check import paths are correct

### "Type errors"
- Run `npm run type-check` to see all TypeScript errors
- Make sure `@types/*` packages are installed

## Building for Production

Use the interactive build script (recommended):

```bash
cd mobile
./build-app.sh
```

Menu: **1** Android APK (local), **2** Android AAB (Play Store), **3** iOS (EAS), **4** Quit. One build per run.

### Validations and credentials

- **Prerequisites:** Script checks `package.json`/`app.json`, Node, `node_modules`; for Android: Java and Android SDK; for iOS: EAS CLI.
- **Android SDK:** Resolved from `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `$HOME/Android/Sdk`, `/usr/lib/android-sdk`, or `/root/android-sdk`.
- **AAB (option 2):** Requires a **release keystore** and is validated before building:
  1. Copy `build-credentials.env.example` to `build-credentials.env` (do not commit).
  2. Set `KEYSTORE_FILE` (path to your `.jks`), `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
  3. Optionally set `EXPECTED_SHA1` to the SHA1 of your Play Console app signing key; the script will verify the keystore and the built AAB match it.
  4. Before building, the script validates the keystore (keytool), shows the fingerprint, and asks for confirmation.
- **APK (option 1):** If `build-credentials.env` is set, the release APK is signed with that keystore; otherwise it uses the debug keystore (not for Play Store).
- **iOS (option 3):** EAS production build; you are prompted to confirm before submitting. Run `npx eas-cli login` once.

### Version and build numbers

Every run of the build script (options 1, 2, or 3) automatically runs `node scripts/update-version.js increment-build`, which increments **Android versionCode** and **iOS buildNumber** (and syncs `app.json` and `android/app/build.gradle`). So each build gets a new version code and can be uploaded without "version code already used" errors. To bump the app version (e.g. 1.0.0 to 1.0.1) as well, run `node scripts/update-version.js increment patch` before building, or use `increment minor` / `increment major` as needed.

### Google Play Console checklist

Before you can roll out a release, fix these in Play Console:

**1. Upload an AAB (fixes “3 Errors”)**

- **“You need to upload an APK or Android App Bundle”** / **“This release does not add or remove any app bundles”**: Create a release (e.g. Production or Internal testing), click **Add from library** or **Upload**, and upload the built AAB (`android/app/build/outputs/bundle/release/app-release.aab`). Save the release.
- **“Doesn’t allow any existing users to upgrade”**: The AAB’s **versionCode** must be higher than any version already in that track. The build script bumps versionCode automatically; if you already uploaded versionCode 1, run `./build-app.sh` again (option 2) so the next AAB has versionCode 2 (or higher), then upload that AAB.

**2. Privacy policy**

- The app uses **CAMERA** (barcode scanning, photo capture). Play requires a **privacy policy URL**. In Play Console go to **App content** and set the **Privacy policy** URL.

**3. Advertising ID declaration (fixes the warning)**

- **“You must complete the advertising ID declaration”**: This app does **not** use the advertising ID (no ads, no ad SDKs). In Play Console go to **App content** (or **Policy and programs**) and open **Advertising ID**. Declare that your app **does not use** the advertising ID. Do **not** add `com.google.android.gms.permission.AD_ID` to the manifest unless you actually use ads.

### Output paths

- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`
- iOS: download IPA from the EAS dashboard.

### Without the menu

```bash
npm run build:android:apk   # APK (uses credentials if build-credentials.env exists)
npm run build:android:aab   # AAB (still requires build-credentials.env and manual gradle setup for signing)
npm run build:ios          # EAS iOS production
```

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## Support

For issues or questions:
1. Check logs: `npx expo start`
2. Review API connectivity
3. Check Docker containers status
4. Read troubleshooting section

## License

Proprietary - All rights reserved

---

**Status**: ✅ Ready for Development  
**Last Updated**: October 8, 2025

