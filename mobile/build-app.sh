#!/usr/bin/env bash
# Zintli mobile – single entry point for app builds.
# Android APK/AAB built locally (AAB requires credentials); iOS built via EAS.
# Usage: ./build-app.sh   (interactive menu)

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

MOBILE_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$MOBILE_ROOT"

# Config from app.json
get_version() {
  node -p "try { require('./app.json').expo.version } catch(e) { '1.0.0' }" 2>/dev/null || echo "1.0.0"
}
get_android_version_code() {
  node -p "try { require('./app.json').expo.android && require('./app.json').expo.android.versionCode } catch(e) { 1 }" 2>/dev/null || echo "1"
}
get_ios_build_number() {
  node -p "try { require('./app.json').expo.ios && require('./app.json').expo.ios.buildNumber } catch(e) { '1' }" 2>/dev/null || echo "1"
}

APP_NAME="Zintli"
VERSION="$(get_version)"

print_status()  { echo -e "${GREEN}[OK] $1${NC}"; }
print_warning() { echo -e "${YELLOW}[WARN] $1${NC}"; }
print_error()   { echo -e "${RED}[ERR] $1${NC}"; }
print_info()    { echo -e "${BLUE}[INFO] $1${NC}"; }

# Resolve Android SDK (same logic as scripts/build-apk.sh)
resolve_android_sdk() {
  if [ -n "$ANDROID_HOME" ]; then
    echo "$ANDROID_HOME"
  elif [ -n "$ANDROID_SDK_ROOT" ]; then
    echo "$ANDROID_SDK_ROOT"
  elif [ -d "$HOME/Android/Sdk" ]; then
    echo "$HOME/Android/Sdk"
  elif [ -d "/usr/lib/android-sdk" ]; then
    echo "/usr/lib/android-sdk"
  elif [ -d "/root/android-sdk" ]; then
    echo "/root/android-sdk"
  else
    echo ""
  fi
}

# Load build-credentials.env if present
load_build_credentials() {
  ANDROID_CREDENTIALS_LOADED=false
  if [ -f "$MOBILE_ROOT/build-credentials.env" ]; then
    set -a
    # shellcheck source=/dev/null
    source "$MOBILE_ROOT/build-credentials.env" 2>/dev/null || true
    set +a
    if [ -n "$KEYSTORE_FILE" ] && [ -n "$KEYSTORE_PASSWORD" ] && [ -n "$KEY_ALIAS" ] && [ -n "$KEY_PASSWORD" ]; then
      ANDROID_CREDENTIALS_LOADED=true
    fi
  fi
}

# Require credentials for AAB; validate keystore and optionally EXPECTED_SHA1
check_android_release_credentials() {
  if [ "$ANDROID_CREDENTIALS_LOADED" != true ]; then
    print_error "AAB for Play Store requires build-credentials.env with KEYSTORE_FILE, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD."
    print_info "Copy build-credentials.env.example to build-credentials.env and set your upload keystore details."
    exit 1
  fi
  local ks_path="$KEYSTORE_FILE"
  [ "${KEYSTORE_FILE:0:1}" != "/" ] && ks_path="$MOBILE_ROOT/$KEYSTORE_FILE"
  if [ ! -f "$ks_path" ]; then
    print_error "Keystore file not found: $ks_path (KEYSTORE_FILE=$KEYSTORE_FILE)"
    exit 1
  fi
  if ! keytool -list -v -keystore "$ks_path" -storepass "$KEYSTORE_PASSWORD" -alias "$KEY_ALIAS" &>/dev/null; then
    print_error "Keystore validation failed: keytool could not list alias '$KEY_ALIAS'. Check path, store password, and key alias."
    exit 1
  fi
  print_status "Keystore validated."
  if [ -n "$EXPECTED_SHA1" ]; then
    local actual_sha1
    actual_sha1=$(keytool -list -v -keystore "$ks_path" -storepass "$KEYSTORE_PASSWORD" -alias "$KEY_ALIAS" 2>/dev/null | grep "SHA1:" | head -1 | sed 's/.*SHA1: *//' | tr -d ' ')
    local expected_nospace
    expected_nospace=$(echo "$EXPECTED_SHA1" | tr -d ' ')
    if [ -z "$actual_sha1" ] || [ "$actual_sha1" != "$expected_nospace" ]; then
      print_error "Keystore SHA1 does not match EXPECTED_SHA1. Play uploads will fail if they do not match."
      print_info "Keystore SHA1: ${actual_sha1:-unknown}"
      print_info "Expected:     $EXPECTED_SHA1"
      exit 1
    fi
    print_status "Keystore SHA1 matches EXPECTED_SHA1."
  fi
}

# Copy keystore into android/app and set gradle.properties
apply_android_credentials() {
  local ks_path="$KEYSTORE_FILE"
  [ "${KEYSTORE_FILE:0:1}" != "/" ] && ks_path="$MOBILE_ROOT/$KEYSTORE_FILE"
  cp "$ks_path" "$MOBILE_ROOT/android/app/upload-keystore.jks"
  print_status "Keystore copied to android/app/upload-keystore.jks"
  local gradle_props="$MOBILE_ROOT/android/gradle.properties"
  sed -i '/^UPLOAD_STORE_FILE=/d' "$gradle_props" 2>/dev/null || true
  sed -i '/^UPLOAD_STORE_PASSWORD=/d' "$gradle_props" 2>/dev/null || true
  sed -i '/^UPLOAD_KEY_ALIAS=/d' "$gradle_props" 2>/dev/null || true
  sed -i '/^UPLOAD_KEY_PASSWORD=/d' "$gradle_props" 2>/dev/null || true
  cat >> "$gradle_props" << EOF

# Release signing (injected by build-app.sh)
UPLOAD_STORE_FILE=upload-keystore.jks
UPLOAD_STORE_PASSWORD=$KEYSTORE_PASSWORD
UPLOAD_KEY_ALIAS=$KEY_ALIAS
UPLOAD_KEY_PASSWORD=$KEY_PASSWORD
EOF
  print_status "gradle.properties updated with release signing."
}

show_keystore_signature() {
  if [ ! -f "$MOBILE_ROOT/android/app/upload-keystore.jks" ]; then
    print_warning "Upload keystore not yet applied (run AAB build to apply)."
    return
  fi
  print_info "Keystore fingerprint:"
  keytool -list -v -keystore "$MOBILE_ROOT/android/app/upload-keystore.jks" -storepass "$KEYSTORE_PASSWORD" -alias "$KEY_ALIAS" 2>/dev/null | grep "SHA1:" || true
  if [ -n "$EXPECTED_SHA1" ]; then
    print_info "Expected (Play Console): $EXPECTED_SHA1"
  fi
}

# Prerequisites: directory, node, node_modules; for Android: Java, SDK; for iOS: EAS
check_prerequisites() {
  if [ ! -f "$MOBILE_ROOT/package.json" ] || [ ! -f "$MOBILE_ROOT/app.json" ]; then
    print_error "Run this script from the mobile app directory (package.json and app.json must exist)."
    exit 1
  fi
  if ! command -v node &>/dev/null; then
    print_error "Node.js is required."
    exit 1
  fi
  if [ ! -d "$MOBILE_ROOT/node_modules" ]; then
    print_warning "node_modules not found. Run: npm install"
    exit 1
  fi
  print_status "Prerequisites OK."
}

check_prerequisites_android() {
  check_prerequisites
  if ! command -v java &>/dev/null; then
    print_error "Java is required for Android builds."
    exit 1
  fi
  local sdk
  sdk=$(resolve_android_sdk)
  if [ -z "$sdk" ] || [ ! -d "$sdk" ]; then
    print_error "Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT, or install SDK to \$HOME/Android/Sdk"
    exit 1
  fi
  print_status "Android SDK: $sdk"
}

check_prerequisites_ios() {
  check_prerequisites
  if ! npx eas-cli --version &>/dev/null; then
    print_error "EAS CLI required. Run: npm install -g eas-cli or use npx eas-cli"
    exit 1
  fi
  print_status "EAS CLI available."
}

write_local_properties() {
  local sdk
  sdk=$(resolve_android_sdk)
  [ -z "$sdk" ] && return 1
  local norm="${sdk//\\/\/}"
  echo "sdk.dir=$norm" > "$MOBILE_ROOT/android/local.properties"
  return 0
}

final_build_confirmation() {
  echo ""
  print_info "Build details:"
  echo "  App version:      $VERSION"
  echo "  Android versionCode: $(get_android_version_code)"
  echo "  iOS build number:   $(get_ios_build_number)"
  show_keystore_signature
  echo ""
  print_warning "This will produce a release build signed with the configured keystore."
  printf "Proceed? (y/N): "
  read -r -n 1 reply
  echo ""
  if [[ ! "$reply" =~ ^[Yy]$ ]]; then
    print_info "Build cancelled."
    exit 0
  fi
}

final_ios_build_confirmation() {
  echo ""
  print_info "iOS build: EAS production profile."
  echo "  App version: $VERSION"
  echo "  iOS build number: $(get_ios_build_number)"
  echo ""
  printf "Proceed with EAS iOS build? (y/N): "
  read -r -n 1 reply
  echo ""
  if [[ ! "$reply" =~ ^[Yy]$ ]]; then
    print_info "Build cancelled."
    exit 0
  fi
}

# Verify built APK/AAB signature matches EXPECTED_SHA1 if set
verify_built_signature() {
  local file_path="$1"
  local label="${2:-artifact}"
  [ ! -f "$file_path" ] && return 0
  [ -z "$EXPECTED_SHA1" ] && return 0
  local built_sha1=""
  if command -v apksigner &>/dev/null; then
    built_sha1=$(apksigner verify --print-certs "$file_path" 2>/dev/null | grep "SHA1:" | head -1 | sed 's/.*SHA1: *//' | tr -d ' ')
  else
    built_sha1=$(unzip -p "$file_path" META-INF/*.RSA 2>/dev/null | keytool -printcert -v 2>/dev/null | grep "SHA1:" | head -1 | sed 's/.*SHA1: *//' | tr -d ' ')
  fi
  local expected_nospace
  expected_nospace=$(echo "$EXPECTED_SHA1" | tr -d ' ')
  if [ -n "$built_sha1" ]; then
    print_info "$label SHA1: $built_sha1"
    if [ "$built_sha1" = "$expected_nospace" ]; then
      print_status "Signature matches EXPECTED_SHA1; ready for Play Store."
    else
      print_warning "Signature does not match EXPECTED_SHA1. Play may reject if app is already signed with another key."
    fi
  fi
}

# Bump versionCode and iOS buildNumber so each store upload has a unique version code
bump_build_numbers() {
  if [ ! -f "$MOBILE_ROOT/scripts/update-version.js" ]; then
    print_warning "scripts/update-version.js not found; skipping version bump."
    return 0
  fi
  node "$MOBILE_ROOT/scripts/update-version.js" increment-build || { print_error "Version bump failed."; exit 1; }
  VERSION="$(get_version)"
  print_status "Build numbers updated. Version: $VERSION, Android versionCode: $(get_android_version_code), iOS build: $(get_ios_build_number)"
}

# Ask user to confirm version upgrade before release build; if yes, bump and return 0
# When non-interactive (no TTY), always bump to avoid duplicate build rejections
ask_version_upgrade_and_bump() {
  local current_vc current_ios reply
  current_vc=$(get_android_version_code)
  current_ios=$(get_ios_build_number)
  echo ""
  print_info "Current build numbers:"
  echo "  Version:     $VERSION"
  echo "  versionCode: $current_vc (Android)"
  echo "  buildNumber: $current_ios (iOS)"
  echo ""
  if [ ! -t 0 ]; then
    print_info "Non-interactive mode: auto-bumping build numbers for store submission."
    bump_build_numbers
    VERSION="$(get_version)"
    return 0
  fi
  print_warning "Store uploads require a higher versionCode/buildNumber each time."
  printf "Upgrade build version for this release? (Y/n): "
  read -r -n 1 reply || reply=""
  echo ""
  if [[ "$reply" =~ ^[Nn]$ ]]; then
    print_info "Skipping version upgrade. Build will use current numbers."
    return 0
  fi
  bump_build_numbers
  VERSION="$(get_version)"
  return 0
}

do_build_apk() {
  check_prerequisites_android
  ask_version_upgrade_and_bump
  load_build_credentials
  if [ "$ANDROID_CREDENTIALS_LOADED" = true ]; then
    check_android_release_credentials
    apply_android_credentials
  else
    print_warning "No build-credentials.env: release APK will be signed with debug keystore (not for Play Store)."
  fi
  if ! write_local_properties; then
    print_error "Could not write android/local.properties (SDK path)."
    exit 1
  fi
  cd "$MOBILE_ROOT"
  NO_BUMP=1 ./scripts/build-apk.sh release
  local apk_path="$MOBILE_ROOT/android/app/build/outputs/apk/release/app-release.apk"
  if [ -f "$apk_path" ]; then
    print_status "APK: $apk_path"
    verify_built_signature "$apk_path" "APK"
  fi
}

do_build_aab() {
  check_prerequisites_android
  ask_version_upgrade_and_bump
  load_build_credentials
  check_android_release_credentials
  apply_android_credentials
  show_keystore_signature
  final_build_confirmation
  if ! write_local_properties; then
    print_error "Could not write android/local.properties (SDK path)."
    exit 1
  fi
  cd "$MOBILE_ROOT"
  NO_BUMP=1 ./scripts/build-aab.sh
  local aab_path="$MOBILE_ROOT/android/app/build/outputs/bundle/release/app-release.aab"
  if [ -f "$aab_path" ]; then
    print_status "AAB: $aab_path"
    verify_built_signature "$aab_path" "AAB"
  else
    print_error "AAB was not produced."
    exit 1
  fi
}

do_build_ios() {
  check_prerequisites_ios
  ask_version_upgrade_and_bump
  final_ios_build_confirmation
  cd "$MOBILE_ROOT"
  npx eas-cli build --platform ios --profile production --non-interactive
  print_status "iOS build submitted. Download IPA from the EAS dashboard."
}

# Version bump functions
do_version_status() {
  echo ""
  node "$MOBILE_ROOT/scripts/update-version.js" status
  echo ""
  printf "Press Enter to continue..."
  read -r
  version_menu
}

do_version_bump() {
  local type="$1"
  echo ""
  node "$MOBILE_ROOT/scripts/update-version.js" increment "$type" || { print_error "Version bump failed."; exit 1; }
  VERSION="$(get_version)"
  echo ""
  print_status "Version updated to $VERSION"
  echo ""
  printf "Press Enter to continue..."
  read -r
  version_menu
}

version_menu() {
  VERSION="$(get_version)"
  echo ""
  echo -e "${BLUE}Version Management (current: $VERSION)${NC}"
  echo "----------------------------------------"
  echo "  1) View current version status"
  echo "  2) Bump PATCH version (x.x.X) - bug fixes"
  echo "  3) Bump MINOR version (x.X.0) - new features"
  echo "  4) Bump MAJOR version (X.0.0) - breaking changes"
  echo "  5) Back to main menu"
  echo ""
  printf "Choice [1-5]: "
  read -r choice
  case "$choice" in
    1) do_version_status ;;
    2) do_version_bump patch ;;
    3) do_version_bump minor ;;
    4) do_version_bump major ;;
    5) main ;;
    *) print_error "Invalid option."; version_menu ;;
  esac
}

# Interactive menu
main() {
  echo ""
  echo -e "${BLUE}$APP_NAME mobile build ($VERSION)${NC}"
  echo "-----------------------------------"
  echo "  1) Android APK (local release)"
  echo "  2) Android AAB (local, for Play Store; requires build-credentials.env)"
  echo "  3) iOS (EAS production, for App Store)"
  echo "  4) Version management (patch/minor/major)"
  echo "  5) Quit"
  echo ""
  printf "Choice [1-5]: "
  read -r choice
  case "$choice" in
    1) do_build_apk ;;
    2) do_build_aab ;;
    3) do_build_ios ;;
    4) version_menu ;;
    5) echo "Bye."; exit 0 ;;
    *) print_error "Invalid option. Enter 1, 2, 3, 4, or 5."; exit 1 ;;
  esac
}

main "$@"
