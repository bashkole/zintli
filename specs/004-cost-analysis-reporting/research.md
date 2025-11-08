# Research: Cost Analysis & Reporting

## Decisions

- Cost Engine: Server-side Node.js service calculating recipe costs from supplier prices
- Data Stores: PostgreSQL (normalized price history, recipe ingredients), Redis cache
- Uploads: CSV via async jobs (chunked parsing; row-level validation)
- Contracts: OpenAPI 3.1; webhooks for price alerts
- Frontend: React Native with offline cached views of recent costs
- Verification: Manual variance checks, dashboard monitoring, targeted contract scripts

## Rationale

- Server-side calculations ensure consistency, auditability, and performance at scale.
- Price history in Postgres supports trend and variance analysis efficiently.
- Async CSV processing avoids request timeouts and improves UX with job status.
- OpenAPI enables integration with external systems and contract-first development.

## Alternatives Considered

- Client-side costing: reduces server load but risks inconsistency and audit gaps.
- No cache: acceptable for small loads, but Redis improves P95 and reduces DB hits.
- Synchronous uploads: simpler but risks timeouts for large files.

## Clarifications Resolved

- Missing supplier prices: use last known price; flag unknowns; allow manual override.
- Currency handling: store prices in source currency + normalized base currency for reports.
- CSV limits: max 10MB; provide templates; row-level error feedback.
- Retention: detailed price/cost 1 year; summaries 3 years.
- Multi-location: all data scoped by tenant/location; cross-location reports via aggregations.

## Risks and Mitigations

- Large datasets slowing reports → precompute recent aggregates; add indexes; paginate.
- CSV data quality issues → strong schema validation; clear error exports.
- Price volatility → alerts with thresholds; rolling averages for trends.

## Network & Port Alignment
- **Modern Costing API (`api`)** – `http://localhost:3000/ai/v1` for costing, pricing, profitability, and report routes.
- **Legacy Data Source** – `http://217.154.113.94:18080/api/` (or local `http://localhost:18080/api/`) used for historical supermarket data until migration completes.
- **Redis** – `redis://localhost:6379` drives CSV job queues and cached aggregates.
- **PostgreSQL** – `postgresql://localhost:5432/zintli_dev` stores price history, recipe costs, and report snapshots.

## Verification Strategy
- **Reporting Smoke Runs**: Manual checks for cost dashboards, supplier comparisons, and CSV uploads prior to release.
- **Job Queue Monitoring**: Metrics for queue depth, failure rates, and processing latency with alerts tied to Redis queues.
- **Contract Scripts**: Targeted HTTP checks ensure `/ai/v1/costing`, `/ai/v1/pricing`, and `/ai/v1/reports` endpoints respond as expected.
- **Legacy Sync Audits**: When removing a legacy dependency, validate modern data parity and update documentation and constitution.

