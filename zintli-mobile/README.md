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
- `API_BASE_URL`: Your Django backend URL (default: http://localhost:18080)
- `FASTAPI_BASE_URL`: Your FastAPI backend URL (when available)

**For Development**: If running on a physical device, replace `localhost` with your computer's IP address:
```bash
# Example for local network
API_BASE_URL=http://192.168.1.100:18080
```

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

# Build for production
npm run build:android
npm run build:ios
npm run build:all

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

The app connects to two backends:

### Django Backend (Port 18080)
- User authentication
- Recipe and food management  
- Shopping lists
- Core CRUD operations

### FastAPI Backend (Port 8000) - Coming Soon
- AI product scraping
- Nutritional calculations
- Cost analysis
- Advanced analytics

## Development

### Running on Physical Device

1. Install Expo Go app on your device:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Make sure your device and computer are on the same WiFi network

3. Update `.env` with your computer's local IP:
   ```bash
   API_BASE_URL=http://192.168.1.XXX:18080
   ```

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
| `API_BASE_URL` | Django backend URL | http://localhost:18080 | Yes |
| `FASTAPI_BASE_URL` | FastAPI backend URL | http://localhost:8000 | No |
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

### Android APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Build
eas build --platform android --profile preview
```

### iOS IPA

```bash
# Requires Apple Developer account
eas build --platform ios --profile preview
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

