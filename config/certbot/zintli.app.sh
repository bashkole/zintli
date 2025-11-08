#!/usr/bin/env bash

# Issue or renew Let's Encrypt certificates for zintli.app and www.zintli.app.
# Usage:
#   sudo ./zintli.app.sh issue
#   sudo ./zintli.app.sh renew
#   sudo ./zintli.app.sh dry-run
#
# The script relies on Certbot's webroot plugin so it does not need to modify
# the Nginx configuration directly. Make sure the webroot path matches the
# document root defined in the Nginx configuration (see config/nginx/zintli.app.conf).

set -euo pipefail

PRIMARY_DOMAIN="zintli.app"
ALT_DOMAIN="www.zintli.app"
EMAIL="admin@zintli.app"
WEBROOT="/var/www/vhosts/zintli.app/httpdocs"
CERTBOT_BIN="$(command -v certbot)"
NGINX_SERVICE="nginx"

if [[ -z "${CERTBOT_BIN}" ]]; then
  echo "certbot binary not found in PATH" >&2
  exit 1
fi

ACTION="${1:-issue}"

case "${ACTION}" in
  issue)
    "${CERTBOT_BIN}" certonly \
      --webroot \
      --webroot-path "${WEBROOT}" \
      --domain "${PRIMARY_DOMAIN}" \
      --domain "${ALT_DOMAIN}" \
      --email "${EMAIL}" \
      --agree-tos \
      --no-eff-email \
      --rsa-key-size 4096 \
      --keep-until-expiring \
      --non-interactive
    ;;
  renew)
    "${CERTBOT_BIN}" renew \
      --webroot \
      --webroot-path "${WEBROOT}" \
      --deploy-hook "systemctl reload ${NGINX_SERVICE}"
    ;;
  dry-run)
    "${CERTBOT_BIN}" renew \
      --dry-run \
      --webroot \
      --webroot-path "${WEBROOT}" \
      --deploy-hook "systemctl reload ${NGINX_SERVICE}"
    ;;
  *)
    echo "Unknown action: ${ACTION}" >&2
    echo "Valid actions: issue, renew, dry-run" >&2
    exit 1
    ;;
esac

echo "Done."

