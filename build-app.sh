#!/usr/bin/env bash
# Root build entry point – redirects to mobile/build-app.sh
# Usage: ./build-app.sh

set -e

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
MOBILE_ROOT="$REPO_ROOT/mobile"

if [ -f "$MOBILE_ROOT/build-app.sh" ]; then
  exec "$MOBILE_ROOT/build-app.sh" "$@"
else
  echo "[ERR] mobile/build-app.sh not found."
  exit 1
fi
