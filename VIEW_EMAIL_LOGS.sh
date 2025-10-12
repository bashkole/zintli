#!/bin/bash
# Quick script to view email logs from Docker

echo "=================================================="
echo "  SMTP EMAIL LOGS - Zintli App"
echo "=================================================="
echo ""
echo "Watching email logs in real-time..."
echo "Press Ctrl+C to stop"
echo ""
echo "=================================================="

docker-compose logs -f backend | grep --color=always -E "📧|✅|❌|⚠️|email|Email|EMAIL|smtp|SMTP"

