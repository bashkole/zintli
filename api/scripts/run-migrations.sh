#!/bin/bash

# Quick Migration Runner Script
# This script runs Prisma migrations in the correct order

set -e

echo "🚀 Starting Prisma Migration Process"
echo ""

# Check if we're in the right directory
if [ ! -f "prisma/schema.prisma" ]; then
    echo "❌ Error: prisma/schema.prisma not found"
    echo "   Please run this script from the api/ directory"
    exit 1
fi

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "⚠️  DATABASE_URL not set, checking .env file..."
    if [ -f ".env" ]; then
        export $(cat .env | grep -v '^#' | xargs)
        echo "✅ Loaded DATABASE_URL from .env"
    else
        echo "❌ DATABASE_URL not set and .env file not found"
        echo "   Please set DATABASE_URL or create .env file"
        exit 1
    fi
fi

echo "📋 Step 1: Checking migration status..."
npx prisma migrate status || true

echo ""
echo "📋 Step 2: Applying migrations..."
npm run db:migrate

echo ""
echo "📋 Step 3: Generating Prisma Client..."
npm run db:generate

echo ""
echo "✅ Migration process complete!"
echo ""
echo "💡 Next steps:"
echo "   1. Restart your API server"
echo "   2. Test the endpoints that were failing"
echo "   3. Check logs for any errors"
