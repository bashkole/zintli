# Database Migration Guide

**Last Updated**: 2025-01-27  
**Purpose**: Step-by-step guide to fix database issues and run migrations

## Quick Fix for Current Issues

If you're seeing errors like:
- `Route /api/space/ not found` → ✅ **FIXED** (route added)
- `Table user_location_assignments does not exist` → **Run migrations below**

## Step 1: Check Current State

### 1.1 Verify Docker Containers

```bash
cd /var/www/vhosts/zintli.app/httpdocs
docker-compose ps
```

You should see:
- `zintli-postgres` (running)
- `zintli-redis` (running)
- `zintli-api` (running, optional)

If containers aren't running:
```bash
docker-compose up -d postgres redis
```

### 1.2 Check Database Connection

```bash
# Test connection
docker-compose exec postgres psql -U zintli -d zintli_dev -c "SELECT version();"
```

If this fails, check:
- Containers are running: `docker-compose ps`
- Database is healthy: `docker-compose exec postgres pg_isready -U zintli`

## Step 2: Check Migration Status

### 2.1 Inside API Container (Recommended)

```bash
cd /var/www/vhosts/zintli.app/httpdocs/api

# Check migration status
docker-compose exec api npx prisma migrate status
```

### 2.2 Or Locally (if DATABASE_URL is set)

```bash
cd /var/www/vhosts/zintli.app/httpdocs/api

# Make sure .env file exists with correct DATABASE_URL
# For Docker: DATABASE_URL=postgresql://zintli:password@postgres:5432/zintli_dev
# For local: DATABASE_URL=postgresql://zintli:password@localhost:5435/zintli_dev

npx prisma migrate status
```

## Step 3: Run Migrations

### 3.1 Apply All Pending Migrations

```bash
cd /var/www/vhosts/zintli.app/httpdocs/api

# Option A: Inside Docker container (recommended)
docker-compose exec api npm run db:migrate

# Option B: Locally (if DATABASE_URL points to correct database)
npm run db:migrate
```

### 3.2 Generate Prisma Client

After migrations, always regenerate the Prisma Client:

```bash
# Inside Docker
docker-compose exec api npm run db:generate

# Or locally
npm run db:generate
```

## Step 4: Verify Tables Were Created

### 4.1 Check if Tables Exist

```bash
docker-compose exec postgres psql -U zintli -d zintli_dev -c "\dt"
```

You should see tables like:
- `users`
- `organizations`
- `locations`
- `user_location_assignments` ← **This was missing!**
- `roles`
- `recipes`
- `suppliers`
- etc.

### 4.2 Check Specific Table

```bash
docker-compose exec postgres psql -U zintli -d zintli_dev -c "\d user_location_assignments"
```

If the table exists, you should see its structure.

## Step 5: Restart API Server

After migrations, restart the API server:

```bash
# If running in Docker
docker-compose restart api

# If running locally
# Stop the server (Ctrl+C) and restart:
cd api
npm run dev
```

## Troubleshooting

### Issue: "Migration already applied" but table doesn't exist

**Solution**: Reset and reapply (⚠️ **WARNING**: Deletes all data!)

```bash
cd api
npx prisma migrate reset  # Development only!
npm run db:migrate
npm run db:generate
```

### Issue: "Cannot connect to database"

**Check**:
1. Docker containers running: `docker-compose ps`
2. DATABASE_URL is correct in `.env`
3. Database is accessible: `docker-compose exec postgres pg_isready -U zintli`

**Fix**:
```bash
# Restart database
docker-compose restart postgres

# Wait a few seconds, then test
docker-compose exec postgres pg_isready -U zintli
```

### Issue: "Prisma Client out of sync"

**Solution**:
```bash
cd api
npm run db:generate
```

### Issue: Migration conflicts

**Check migration status**:
```bash
cd api
npx prisma migrate status
```

**If migrations are pending**, apply them:
```bash
npm run db:migrate
```

**If there are conflicts**, you may need to:
1. Check what migrations exist: `ls -la prisma/migrations/`
2. Manually resolve conflicts
3. Or reset (development only): `npx prisma migrate reset`

## Using the Migration Check Script

We've created a helper script to check and apply migrations:

```bash
cd /var/www/vhosts/zintli.app/httpdocs/api
./scripts/check-migrations.sh
```

This script will:
1. Check database connection
2. Check migration status
3. Prompt to apply pending migrations
4. Generate Prisma Client

## Common Commands Reference

```bash
# Check migration status
npx prisma migrate status

# Apply migrations
npm run db:migrate

# Generate Prisma Client
npm run db:generate

# View database in Prisma Studio
npm run db:studio

# Check what tables exist
docker-compose exec postgres psql -U zintli -d zintli_dev -c "\dt"

# View specific table structure
docker-compose exec postgres psql -U zintli -d zintli_dev -c "\d table_name"

# Backup database
docker-compose exec postgres pg_dump -U zintli zintli_dev > backup.sql

# Restore database
docker-compose exec -T postgres psql -U zintli zintli_dev < backup.sql
```

## Next Steps After Migrations

1. ✅ Verify API server starts without errors
2. ✅ Test endpoints that were failing (e.g., `/api/user/`, `/api/space/`)
3. ✅ Check logs for any remaining errors
4. ✅ Test mobile app navigation

## Related Documentation

- [Database Architecture](./DATABASE-ARCHITECTURE.md) - Full database documentation
- [API README](../api/README.md) - API setup instructions
- [Docker Compose](../docker-compose.yml) - Container configuration
