# Quickstart: Cost Analysis & Reporting

1. Checkout branch `004-cost-analysis-reporting`.
2. Ensure Postgres and Redis are configured.
3. Apply migrations for price history, recipe cost, uploads, reports.
4. Start API and mobile apps.
5. Use OpenAPI contracts to scaffold tests.
6. Test CSV uploads (sales, stock) and monitor async job status.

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


