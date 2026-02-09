# Architecture Summary - Current State

**Last Updated**: 2025-01-27  
**Status**: Production Ready

## Current Active Architecture

The Zintli platform currently uses:

```
Mobile App (React Native)
    ↓
Express API (Node.js/TypeScript) - Port 3000
    ↓
Prisma ORM
    ↓
PostgreSQL Database (zintli_dev)
```

## Key Points

### ✅ What's Active

1. **Express API** (`/api` directory)
   - Node.js/TypeScript backend
   - Prisma ORM for database access
   - Serves mobile app on port 3000
   - All API endpoints under `/api/*`

2. **Prisma Database Schema**
   - Location: `api/prisma/schema.prisma`
   - Migrations: `api/prisma/migrations/`
   - Tables: `users`, `organizations`, `locations`, `user_location_assignments`, etc.

3. **PostgreSQL Database**
   - Database: `zintli_dev`
   - User: `zintli`
   - Managed via Docker Compose

### ⚠️ What's NOT Active (Archive)

1. **Django Backend** (`.archive/zintli/`)
   - Exists but not currently serving mobile app
   - Uses different table naming (`cookbook_*` prefix)
   - Do NOT run Django migrations if using Prisma

## Database Setup

### Quick Start

```bash
# 1. Start database
docker-compose up -d postgres redis

# 2. Run migrations
cd api
npm run db:setup

# 3. Start API
npm run dev
```

### Migration Commands

```bash
# Check migration status
npm run db:migrate:status

# Apply migrations
npm run db:migrate

# Generate Prisma Client
npm run db:generate

# Check and fix migrations (interactive)
npm run db:check

# Full setup (migrate + generate)
npm run db:setup
```

## Common Issues Resolved

### ✅ Fixed: Missing `/api/space/` Route
- **Issue**: Mobile app called `/api/space/` but route didn't exist
- **Fix**: Added route alias in `api/src/index.ts`
- **Status**: ✅ Resolved

### ✅ Fixed: Missing `user_location_assignments` Table
- **Issue**: Controllers queried table that didn't exist
- **Fix**: 
  1. Added graceful error handling in controllers
  2. Run migrations to create table: `npm run db:migrate`
- **Status**: ✅ Code fixed, migrations need to be run

## Important Notes

1. **Do NOT mix Prisma and Django migrations**
   - They use different schemas
   - Running both will cause conflicts

2. **Always run migrations after schema changes**
   ```bash
   npm run db:migrate
   npm run db:generate
   ```

3. **Check migration status regularly**
   ```bash
   npm run db:migrate:status
   ```

## Documentation

- [Database Architecture](./DATABASE-ARCHITECTURE.md) - Full database docs
- [Migration Guide](./MIGRATION-GUIDE.md) - Step-by-step migration instructions
- [API README](../api/README.md) - API setup and usage

## Troubleshooting

If you see "table does not exist" errors:

1. Check migration status: `npm run db:migrate:status`
2. Apply migrations: `npm run db:migrate`
3. Generate Prisma Client: `npm run db:generate`
4. Restart API server

For more help, see [Migration Guide](./MIGRATION-GUIDE.md).
