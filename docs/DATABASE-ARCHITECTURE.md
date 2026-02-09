# Database Architecture Documentation

**Last Updated**: 2025-01-27  
**Status**: Current Production Setup

## Overview

The Zintli platform uses **PostgreSQL** as the primary database. Currently, the **Express API (Node.js/TypeScript)** with **Prisma ORM** is the active backend system serving the mobile app.

## Current Architecture

```
┌─────────────────────┐
│  Mobile App         │
│  (React Native)     │
└──────────┬──────────┘
           │
           │ HTTP/REST
           ▼
┌─────────────────────┐
│  Express API        │
│  (Node.js/TypeScript)│
│  Port: 3000         │
│  ORM: Prisma        │
└──────────┬──────────┘
           │
           │ Prisma Client
           ▼
┌─────────────────────┐
│  PostgreSQL         │
│  Database: zintli_dev│
│  Port: 5435 (host)  │
└─────────────────────┘
```

## Database Configuration

### Connection Details

- **Database Name**: `zintli_dev`
- **User**: `zintli`
- **Password**: `password` (change in production!)
- **Host**: `postgres` (Docker) or `localhost` (local)
- **Port**: `5432` (Docker) or `5435` (host mapping)

### Connection String Format

```
postgresql://zintli:password@postgres:5432/zintli_dev
```

For local development (outside Docker):
```
postgresql://zintli:password@localhost:5435/zintli_dev
```

## Prisma ORM

### Schema Location
- **Schema File**: `api/prisma/schema.prisma`
- **Migrations**: `api/prisma/migrations/`

### Key Models

The Prisma schema includes:
- `User` - User accounts with authentication
- `Organization` - Multi-tenant organizations
- `Location` - Physical locations/sites
- `Role` - Role-based access control
- `UserLocationAssignment` - User-to-location mappings
- `Recipe` - Recipe management
- `Supplier` - Supplier/vendor management
- `Product` - Product catalog
- `Session` - Authentication sessions
- And more...

### Running Migrations

```bash
# Navigate to API directory
cd api

# Generate Prisma Client (after schema changes)
npm run db:generate

# Create and apply new migration
npm run db:migrate

# Apply migrations in production
npx prisma migrate deploy

# View database in Prisma Studio
npm run db:studio
```

## Django Backend (Legacy/Archive)

**Note**: Django backend exists in `.archive/zintli/` but is **not currently active** for the mobile app.

The Django backend uses:
- Django ORM
- Same PostgreSQL database (`zintli_dev`)
- Different table naming convention (`cookbook_*` prefix)

**Important**: Do not run Django migrations if using Prisma. They use different schemas and will conflict.

## Database Setup Instructions

### Initial Setup

1. **Start Docker containers**:
   ```bash
   docker-compose up -d postgres redis
   ```

2. **Wait for database to be ready** (healthcheck passes)

3. **Run Prisma migrations**:
   ```bash
   cd api
   npm run db:migrate
   ```

4. **Generate Prisma Client**:
   ```bash
   npm run db:generate
   ```

5. **Seed database** (optional):
   ```bash
   npm run db:seed
   ```

### Verifying Database State

Check if tables exist:
```bash
docker-compose exec postgres psql -U zintli -d zintli_dev -c "\dt"
```

Check Prisma migration status:
```bash
cd api
npx prisma migrate status
```

## Common Issues and Solutions

### Issue: "Table does not exist" errors

**Solution**: Run Prisma migrations
```bash
cd api
npm run db:migrate
```

### Issue: "Prisma Client out of sync"

**Solution**: Regenerate Prisma Client
```bash
cd api
npm run db:generate
```

### Issue: Migration conflicts

**Solution**: 
1. Check migration status: `npx prisma migrate status`
2. If migrations are pending, apply them: `npm run db:migrate`
3. If there are conflicts, resolve manually or reset (development only):
   ```bash
   npx prisma migrate reset  # WARNING: Deletes all data!
   ```

### Issue: Database connection errors

**Check**:
1. Docker containers are running: `docker-compose ps`
2. Database is healthy: `docker-compose exec postgres pg_isready -U zintli`
3. Connection string in `.env` matches Docker setup
4. Port mappings are correct (5435 on host → 5432 in container)

## Migration Workflow

### Development

1. Modify `api/prisma/schema.prisma`
2. Create migration: `npm run db:migrate`
3. Migration is automatically applied
4. Prisma Client is regenerated

### Production

1. Modify `api/prisma/schema.prisma`
2. Create migration: `npm run db:migrate`
3. Commit migration files to git
4. Deploy code
5. Run: `npx prisma migrate deploy` (applies pending migrations)

## Database Backup and Restore

### Backup

```bash
docker-compose exec postgres pg_dump -U zintli zintli_dev > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Restore

```bash
docker-compose exec -T postgres psql -U zintli zintli_dev < backup_20250127_120000.sql
```

## Important Notes

1. **Do not mix Prisma and Django migrations** - They use different schemas
2. **Always backup before migrations** in production
3. **Test migrations in development** first
4. **Keep migration files in version control**
5. **Never edit migration files** after they've been applied

## Troubleshooting

### Check Migration Status
```bash
cd api
npx prisma migrate status
```

### View Database Schema
```bash
cd api
npx prisma db pull  # Pulls current DB schema
```

### Reset Database (Development Only!)
```bash
cd api
npx prisma migrate reset  # WARNING: Deletes all data!
```

### Manual SQL Execution
```bash
docker-compose exec postgres psql -U zintli -d zintli_dev
```

## Related Documentation

- [API README](../api/README.md)
- [Docker Setup](../docker-compose.yml)
- [Prisma Documentation](https://www.prisma.io/docs)
