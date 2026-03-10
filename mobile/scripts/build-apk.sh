#!/usr/bin/env bash
# Build Android APK locally (no EAS). Requires Android SDK.
# Usage: from repo root (mobile/), run:
#   ./scripts/build-apk.sh [debug|release]
# Or: npm run build:apk [-- release]

set -e
MOBILE_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$MOBILE_ROOT/android"
LOCAL_PROP="$ANDROID_DIR/local.properties"

# Resolve Android SDK path
if [ -n "$ANDROID_HOME" ]; then
  SDK_DIR="$ANDROID_HOME"
elif [ -n "$ANDROID_SDK_ROOT" ]; then
  SDK_DIR="$ANDROID_SDK_ROOT"
elif [ -d "$HOME/Android/Sdk" ]; then
  SDK_DIR="$HOME/Android/Sdk"
elif [ -d "/usr/lib/android-sdk" ]; then
  SDK_DIR="/usr/lib/android-sdk"
elif [ -d "/root/android-sdk" ]; then
  SDK_DIR="/root/android-sdk"
else
  echo "Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT, or install SDK to \$HOME/Android/Sdk"
  exit 1
fi

# Gradle expects sdk.dir with forward slashes on Unix
SDK_DIR_NORM="${SDK_DIR//\\/\/}"
echo "sdk.dir=$SDK_DIR_NORM" > "$LOCAL_PROP"
echo "Using Android SDK: $SDK_DIR"

VARIANT="${1:-release}"
case "$VARIANT" in
  debug)  TASK="assembleDebug"  ;;
  release) TASK="assembleRelease" ;;
  *)
    echo "Usage: $0 [debug|release]"
    exit 1
    ;;
esac

# Bump versionCode and iOS buildNumber for release builds so each build has a unique version code
# Skip when NO_BUMP=1 (build-app.sh handles version upgrade with user prompt)
if [ "$VARIANT" = "release" ] && [ -z "$NO_BUMP" ] && [ -f "$MOBILE_ROOT/scripts/update-version.js" ]; then
  echo "Bumping version code and iOS build number..."
  node "$MOBILE_ROOT/scripts/update-version.js" increment-build || exit 1
fi

cd "$ANDROID_DIR"
# Do not run 'clean' - it removes native lib prefab outputs (e.g. react-native-reanimated) and breaks the build.
./gradlew "$TASK"

if [ "$VARIANT" = "debug" ]; then
  APK="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
  echo "APK: $APK"
  echo "Note: Debug build loads JS from Metro. Run 'npx expo start' and connect device to use this APK."
else
  APK="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
  echo "APK: $APK"
  echo "Release build: JS is bundled; no Metro needed."
fi
