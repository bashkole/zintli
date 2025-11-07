#!/bin/bash

# Clear all caches
rm -rf .metro-cache .expo node_modules/.cache

# Start Expo with explicit project root
cd /var/www/vhosts/zintli.app/httpdocs/mobile
npx expo start --clear --port 8081
