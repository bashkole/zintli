#!/bin/bash

# Migration Check and Apply Script
# This script checks the database state and applies Prisma migrations if needed

set -e

echo "🔍 Checking database connection..."

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL environment variable not set"
    echo "   Please set it in your .env file or export it"
    exit 1
fi

echo "✅ DATABASE_URL is set"

# Check if we can connect to the database
echo "🔍 Testing database connection..."
if npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
    echo "✅ Database connection successful"
else
    echo "❌ Cannot connect to database"
    echo "   Please check:"
    echo "   1. Docker containers are running: docker-compose ps"
    echo "   2. DATABASE_URL is correct in .env file"
    echo "   3. Database is accessible"
    exit 1
fi

# Check migration status
echo ""
echo "🔍 Checking migration status..."
MIGRATION_STATUS=$(npx prisma migrate status 2>&1)

if echo "$MIGRATION_STATUS" | grep -q "Database schema is up to date"; then
    echo "✅ Database schema is up to date"
    exit 0
elif echo "$MIGRATION_STATUS" | grep -q "Following migration have not yet been applied"; then
    echo "⚠️  Pending migrations detected"
    echo ""
    echo "📋 Pending migrations:"
    echo "$MIGRATION_STATUS"
    echo ""
    read -p "Apply pending migrations? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🚀 Applying migrations..."
        npm run db:migrate
        echo "✅ Migrations applied successfully"
    else
        echo "❌ Migrations not applied. Please run 'npm run db:migrate' manually"
        exit 1
    fi
else
    echo "⚠️  Migration status unclear:"
    echo "$MIGRATION_STATUS"
    echo ""
    echo "💡 Try running: npm run db:migrate"
    exit 1
fi

# Generate Prisma Client
echo ""
echo "🔧 Generating Prisma Client..."
npm run db:generate
echo "✅ Prisma Client generated"

echo ""
echo "✅ All checks passed!"
