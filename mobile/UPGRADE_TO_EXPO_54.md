# Expo SDK 54 Upgrade Guide

**Date**: 2025-12-05  
**From**: Expo SDK 52 → **To**: Expo SDK 54

## Overview

This upgrade includes major version updates:
- **React**: 18.3.1 → 19.1.0 (Major version change)
- **React Native**: 0.76.9 → 0.81.3 (Major version change)
- **Expo SDK**: 52 → 54

## Key Changes in Expo SDK 54

1. **React Native 0.81**: Performance improvements and new APIs
2. **React 19.1.0**: Major React version with new features and breaking changes
3. **Precompiled React Native for iOS**: Significantly faster iOS build times
4. **iOS 26 Support**: Liquid Glass design language support
5. **Android 16 Enhancements**: Edge-to-edge layouts enabled by default, predictive back gestures

## Prerequisites

- **Node.js**: Version 20.19.4 or later (required)
- **Xcode**: Version 16.1 or later (required for iOS builds)

## Upgrade Steps

### 1. Update Dependencies

The `package.json` has been updated with the core packages. To get exact compatible versions for all Expo packages, run:

```bash
cd mobile
npm install
npx expo install --fix
```

This command will automatically update all Expo packages to SDK 54 compatible versions.

### 2. Update Native Projects

If you have native code directories (`android` or `ios`), you may need to regenerate them:

```bash
# Option 1: Delete and regenerate (if using continuous native generation)
rm -rf android ios
npx expo prebuild

# Option 2: Update existing native projects
# For iOS:
cd ios
pod install
cd ..

# Check the Native Project Upgrade Helper:
# https://docs.expo.dev/bare/upgrade/
```

### 3. Clear Cache and Reinstall

After upgrading, clear caches and reinstall:

```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and lock file
rm -rf node_modules package-lock.json

# Reinstall
npm install
npx expo install --fix
```

### 4. Run Expo Doctor

Check for potential issues:

```bash
npx expo-doctor
```

This will identify common problems and suggest fixes.

## Breaking Changes to Review

### React 19 Breaking Changes

React 19 includes several breaking changes. Key areas to check:

1. **Refs as Regular Props**: Refs are now passed as regular props (no longer need `forwardRef` in many cases)
2. **Context as Provider**: Context can now be used directly as a Provider
3. **Async Actions**: Form actions can now be async
4. **New JSX Transform**: Automatic JSX runtime improvements

### React Native 0.81 Changes

1. **New Architecture**: Final release with Legacy Architecture support - consider migrating
2. **Performance Improvements**: Better memory management and rendering
3. **API Changes**: Some deprecated APIs removed

### Expo SDK 54 Specific

1. **Async Storage**: Updated to v2.1.0 (major version change)
2. **Package Versions**: Many Expo packages have been updated - run `npx expo install --fix` to get exact versions

## Testing Checklist

After the upgrade, thoroughly test:

- [ ] App builds successfully (`npm run android` / `npm run ios`)
- [ ] Authentication flow works
- [ ] Navigation works correctly
- [ ] Camera permissions and functionality
- [ ] File system operations
- [ ] Async storage operations (auth tokens, cache)
- [ ] Network requests and API calls
- [ ] Forms and user input
- [ ] Image picking and display
- [ ] All screens render correctly

## Common Issues and Solutions

### Issue: "Couldn't find the prevent remove context" error

**Solution**:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Issue: Pod install fails (iOS)

**Solution**:
```bash
cd ios
rm -rf Pods Podfile.lock
pod deintegrate
pod install
cd ..
```

### Issue: Metro bundler errors

**Solution**:
```bash
npx expo start --clear
```

### Issue: Type errors with React 19

React 19 types may cause TypeScript errors. Update `@types/react`:
```bash
npm install --save-dev @types/react@~19.0.0
```

## Rollback Plan

If you encounter critical issues, you can rollback:

```bash
# Revert package.json changes
git checkout package.json

# Reinstall previous versions
npm install
npx expo install --fix
```

## Additional Resources

- [Expo SDK 54 Release Notes](https://expo.dev/changelog/sdk-54)
- [Expo Upgrade Walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/)
- [Native Project Upgrade Helper](https://docs.expo.dev/bare/upgrade/)
- [React 19 Release Notes](https://react.dev/blog/2024/04/25/react-19)
- [React Native 0.81 Release Notes](https://reactnative.dev/blog/2024/12/03/version-081)

## Notes

- The upgrade to React 19 is a major change - test thoroughly
- Some third-party libraries may not yet support React 19 - check compatibility
- Consider running `npx expo-doctor` regularly during development
- This is the final Expo SDK release with Legacy Architecture support - plan migration to New Architecture
