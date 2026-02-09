# Quick Fix Guide - Database Issues

**If your app is broken, follow these steps:**

## Step 1: Start Database

```bash
cd /var/www/vhosts/zintli.app/httpdocs
docker-compose up -d postgres redis
```

## Step 2: Run Migrations

```bash
cd api
npm run db:setup
```

This will:
- Check migration status
- Apply pending migrations
- Generate Prisma Client

## Step 3: Restart API

```bash
# If in Docker
docker-compose restart api

# If running locally
npm run dev
```

## That's It!

Your database should now be fixed. The missing `user_location_assignments` table and other tables will be created.

## Still Having Issues?

1. **Check migration status**:
   ```bash
   npm run db:migrate:status
   ```

2. **Manual migration**:
   ```bash
   npm run db:migrate
   npm run db:generate
   ```

3. **Check database connection**:
   ```bash
   docker-compose exec postgres psql -U zintli -d zintli_dev -c "\dt"
   ```

4. **See full documentation**:
   - [Migration Guide](./docs/MIGRATION-GUIDE.md)
   - [Database Architecture](./docs/DATABASE-ARCHITECTURE.md)

## What Was Fixed

✅ Added `/api/space/` route (was causing 404 errors)  
✅ Fixed code to handle missing `user_location_assignments` table gracefully  
✅ Created migration scripts and documentation  

**Next**: Run migrations to create the missing tables!
