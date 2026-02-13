#!/bin/bash
#
# Nginx Deployment Script for zintli.app
# This script copies the Nginx config and reloads Nginx
#

set -e

echo "Deploying Nginx configuration for zintli.app..."

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root (use sudo)"
    exit 1
fi

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"
NGINX_CONFIG="$PROJECT_ROOT/config/nginx/zintli.app.conf"
NGINX_AVAILABLE="/etc/nginx/sites-available/zintli.app.conf"
NGINX_ENABLED="/etc/nginx/sites-enabled/zintli.app.conf"

# Check if config file exists
if [ ! -f "$NGINX_CONFIG" ]; then
    echo "Error: Nginx config file not found at $NGINX_CONFIG"
    exit 1
fi

# Copy config to sites-available (nginx includes only *.conf)
echo "Copying Nginx config to sites-available..."
cp "$NGINX_CONFIG" "$NGINX_AVAILABLE"

# Create symlink in sites-enabled if it doesn't exist
if [ ! -L "$NGINX_ENABLED" ]; then
    echo "Creating symlink in sites-enabled..."
    ln -s "$NGINX_AVAILABLE" "$NGINX_ENABLED"
fi

# Test Nginx configuration
echo "Testing Nginx configuration..."
if nginx -t; then
    echo "Nginx configuration test passed"
else
    echo "Error: Nginx configuration test failed"
    exit 1
fi

# Reload Nginx
echo "Reloading Nginx..."
systemctl reload nginx

echo ""
echo "Nginx configuration deployed successfully!"
echo ""
echo "Config: $NGINX_AVAILABLE"
echo "Symlink: $NGINX_ENABLED"
echo ""
echo "To verify, check:"
echo "  - Nginx status: systemctl status nginx"
echo "  - Nginx logs: tail -f /var/log/nginx/zintli.app.error.log"
echo "  - Test endpoint: curl -I https://zintli.app/api/health"

