# Quickstart: Cost Analysis & Reporting

1. Checkout branch `004-cost-analysis-reporting`.
2. Ensure Postgres and Redis are configured.
3. Apply migrations for price history, recipe cost, uploads, reports.
4. Start API and mobile apps.
5. Use OpenAPI contracts to scaffold tests.
6. Test CSV uploads (sales, stock) and monitor async job status.

## Environment
- `DATABASE_URL=postgresql://zintli:password@localhost:5432/zintli_dev`
- `REDIS_URL=redis://localhost:6379`
- `PORT=3000`
- `NODE_ENV=development`
- `LEGACY_API_BASE_URL=http://localhost:18080`
- `CORS_ORIGINS=http://localhost:3001,http://localhost:19000`
- `UPLOAD_STORAGE_URL=` (optional; point to S3/minio for large CSV retention)

## Commands
- npm run dev:api
- npm run dev:mobile
- npm run jobs:queue (start Redis-backed workers)
- npm run lint:watch


