# Quickstart: Supplier Management

1. Checkout branch `003-supplier-management`.
2. Install dependencies and set environment for Postgres and Redis.
3. Apply database migrations (Prisma) for entities in data-model.
4. Start API server and mobile app.
5. Use OpenAPI contract to scaffold API tests with Supertest.
6. Validate offline flows: create order offline, sync when online.

## Environment
- `DATABASE_URL=postgresql://zintli:password@localhost:5432/zintli_dev`
- `REDIS_URL=redis://localhost:6379`
- `PORT=3000`
- `NODE_ENV=development`
- `LEGACY_API_BASE_URL=http://localhost:18080`
- `CORS_ORIGINS=http://localhost:3001,http://localhost:19000`

## Commands
- npm run dev:api
- npm run dev:mobile
- npm run lint:watch (monitor health; full test suite intentionally minimal)


