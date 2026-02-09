#!/bin/bash
#
# UFW Firewall Configuration Script for zintli.app
# This script configures UFW to allow necessary ports for the application
#

set -e

echo "Configuring UFW firewall for zintli.app..."

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root (use sudo)"
    exit 1
fi

# Allow HTTP (port 80)
echo "Allowing HTTP (port 80)..."
ufw allow 80/tcp comment 'HTTP for zintli.app'

# Allow HTTPS (port 443)
echo "Allowing HTTPS (port 443)..."
ufw allow 443/tcp comment 'HTTPS for zintli.app'

# Allow FastAPI backend (port 8018) - only from localhost
echo "Allowing FastAPI backend (port 8018) from localhost..."
ufw allow from 127.0.0.1 to any port 8018 proto tcp comment 'FastAPI backend - localhost only'

# Allow SSH (port 22) - important to keep this open
echo "Ensuring SSH (port 22) is allowed..."
ufw allow 22/tcp comment 'SSH'

# Enable UFW if not already enabled
if ! ufw status | grep -q "Status: active"; then
    echo "Enabling UFW..."
    ufw --force enable
else
    echo "UFW is already enabled"
fi

# Show status
echo ""
echo "UFW Status:"
ufw status numbered

echo ""
echo "Firewall configuration complete!"
echo ""
echo "Note: Ports 3000, 8018 and 18080 are restricted to localhost only."
echo "External access is handled through Nginx on ports 80/443."

