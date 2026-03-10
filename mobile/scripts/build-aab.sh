#!/usr/bin/env bash
# Build Android App Bundle (AAB) locally for Play Store upload. Requires Android SDK.
# Usage: from repo root (mobile/), run:
#   ./scripts/build-aab.sh
# Or: npm run build:android:aab
#
# For Play Store you must sign the AAB with a release keystore. Configure signing in
# android/app/build.gradle (release signingConfig) or use EAS: npm run build:android:eas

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

SDK_DIR_NORM="${SDK_DIR//\\/\/}"
echo "sdk.dir=$SDK_DIR_NORM" > "$LOCAL_PROP"
echo "Using Android SDK: $SDK_DIR"

# Bump versionCode and iOS buildNumber so each upload has a unique version code
# Skip when NO_BUMP=1 (build-app.sh handles version upgrade with user prompt)
if [ -z "$NO_BUMP" ] && [ -f "$MOBILE_ROOT/scripts/update-version.js" ]; then
  echo "Bumping version code and iOS build number..."
  node "$MOBILE_ROOT/scripts/update-version.js" increment-build || exit 1
fi

cd "$ANDROID_DIR"
# Do not run 'clean' - it removes react-native-reanimated prefab output and breaks the build.
./gradlew bundleRelease

AAB="$ANDROID_DIR/app/build/outputs/bundle/release/app-release.aab"
echo "AAB: $AAB"
echo "Upload this file to Google Play Console. For store release, configure a release keystore in android/app/build.gradle."
