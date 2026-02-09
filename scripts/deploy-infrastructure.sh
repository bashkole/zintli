#!/bin/bash
#
# Complete Infrastructure Deployment Script for zintli.app
# This script configures UFW firewall and deploys Nginx configuration
#

set -e

echo "=========================================="
echo "zintli.app Infrastructure Deployment"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Error: Please run as root (use sudo)"
    exit 1
fi

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

echo "Project root: $PROJECT_ROOT"
echo ""

# Step 1: Configure UFW Firewall
echo "Step 1: Configuring UFW Firewall..."
echo "-----------------------------------"
bash "$SCRIPT_DIR/configure-firewall.sh"
echo ""

# Step 2: Deploy Nginx Configuration
echo "Step 2: Deploying Nginx Configuration..."
echo "----------------------------------------"
bash "$SCRIPT_DIR/deploy-nginx.sh"
echo ""

# Step 3: Verify Services
echo "Step 3: Verifying Services..."
echo "------------------------------"

# Check if Nginx is running
if systemctl is-active --quiet nginx; then
    echo "✓ Nginx is running"
else
    echo "✗ Nginx is not running"
    echo "  Starting Nginx..."
    systemctl start nginx
fi

# Check if UFW is active
if ufw status | grep -q "Status: active"; then
    echo "✓ UFW is active"
else
    echo "✗ UFW is not active"
fi

# Check if backend services are accessible
echo ""
echo "Testing backend connectivity..."

# Test Node/Express API (port 3000)
if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/health | grep -q "200\|404"; then
    echo "✓ Node/Express API (port 3000) is accessible"
else
    echo "⚠ Node/Express API (port 3000) may not be running"
fi

# Test Django API (port 18080)
if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:18080/api/ | grep -q "200\|301\|302\|401\|403\|404"; then
    echo "✓ Django API (port 18080) is accessible"
else
    echo "⚠ Django API (port 18080) may not be running"
fi

echo ""
echo "=========================================="
echo "Deployment Complete!"
echo "=========================================="
echo ""
echo "Next Steps:"
echo "1. Ensure your backend services are running:"
echo "   - Node/Express API on port 3000"
echo "   - Django API on port 18080"
echo ""
echo "2. Update your API .env file with production CORS origins:"
echo "   CORS_ORIGINS=https://zintli.app,https://www.zintli.app"
echo ""
echo "3. Test the endpoints:"
echo "   curl -I https://zintli.app/api/health"
echo "   curl -I https://zintli.app/api/auth/login/"
echo ""
echo "4. Check Nginx logs if issues persist:"
echo "   tail -f /var/log/nginx/zintli.app.error.log"
echo "   tail -f /var/log/nginx/zintli.app.access.log"
echo ""

