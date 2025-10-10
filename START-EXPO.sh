#!/bin/bash
# Start Expo Development Server
# Usage: ./START-EXPO.sh

echo "🚀 Starting Zintli Mobile App with Expo"
echo ""

# Kill any existing Expo processes
echo "📋 Cleaning up existing processes..."
pkill -f "expo start" 2>/dev/null
sleep 2

# Navigate to mobile directory
cd /var/www/vhosts/zintli.app/httpdocs/zintli-mobile

# Clear cache
echo "🧹 Clearing Expo cache..."
npx expo start --clear &

# Wait for startup
echo "⏳ Starting Expo Dev Server..."
sleep 5

# Get server IP
SERVER_IP=$(hostname -I | awk '{print $1}')

echo ""
echo "✅ Expo Dev Server Started!"
echo ""
echo "📱 Access Methods:"
echo ""
echo "1. Web Browser (DevTools):"
echo "   http://${SERVER_IP}:8081"
echo "   or"
echo "   http://localhost:8081"
echo ""
echo "2. Expo Go App:"
echo "   - Install Expo Go on your phone"
echo "   - Scan QR code from browser above"
echo ""
echo "3. iOS Simulator (if on Mac):"
echo "   Press 'i' in terminal or click in DevTools"
echo ""
echo "4. Android Emulator:"
echo "   Press 'a' in terminal or click in DevTools"
echo ""
echo "📊 Check status:"
echo "   curl http://localhost:8081/status"
echo ""
echo "🛑 To stop: pkill -f 'expo start'"
echo ""
echo "Press Ctrl+C to view logs, or close this window"
echo ""

# Follow logs
tail -f /dev/null

