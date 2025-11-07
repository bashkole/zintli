# Quickstart: Supplier Management

1. Checkout branch `003-supplier-management`.
2. Install dependencies and set environment for Postgres and Redis.
3. Apply database migrations (Prisma) for entities in data-model.
4. Start API server and mobile app.
5. Use OpenAPI contract to scaffold API tests with Supertest.
6. Validate offline flows: create order offline, sync when online.

## Environment
- DATABASE_URL=postgres://...
- REDIS_URL=redis://...
- OAUTH_ISSUER=...
- OAUTH_CLIENT_ID=...
- OAUTH_CLIENT_SECRET=...

## Commands
- npm run dev:api
- npm run dev:mobile
- npm test


