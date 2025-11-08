# Research: Supplier Management & Performance Tracking

## Decisions

- Language/Version: Node.js 18+, React Native 0.72+, React 18+
- Backend Framework: Express.js
- ORM: Prisma (PostgreSQL)
- Cache/Session: Redis
- Mobile Data Layer: React Query + SQLite (offline cache)
- AuthN/Z: OAuth 2.0 + RBAC (role/location scoped)
- API Style: REST with OpenAPI 3.1, webhooks for updates
- Verification: Manual procurement smoke flows, supplier data integrity scripts, log dashboards
- Observability: pino logging, health checks; OpenTelemetry later
- Notifications: Webhooks + email (pluggable)

## Rationale

- Express + Prisma: productive, type-safe Postgres access, straightforward APIs.
- React Native mandated by constitution; React Query simplifies sync and cache policies.
- SQLite offline enables supplier lookup and order capture without connectivity.
- OAuth 2.0 aligns with integration needs; RBAC fits multi-location governance.
- OpenAPI enables contract-first development and external integrations.

## Alternatives Considered

- NestJS → strong structure but heavier; Express suffices for scope.
- TypeORM → mature but slower; Prisma developer experience preferred.
- GraphQL → flexible but adds complexity; REST is adequate for CRUD + workflows.
- Redux → unnecessary for server state; React Query preferred; UI uses local state.

## Clarifications Resolved

- Offline scope: View suppliers, create/edit orders, capture deliveries offline; invoices read-only offline.
- Sync strategy: Last-write-wins for non-financial fields; server-side validation for financial fields (prices, invoices).
- Performance goal: P95 < 3s; 1000 concurrent users; 100+ suppliers initially.
- Auditability: All write operations produce immutable audit records.

## Risks and Mitigations

- Offline conflicts → field-level merge policies and server validation.
- Price changes mid-order → snapshot unit price on order line; adjustments via credits.
- Multi-location leakage → enforce tenant/location scoping in all queries and indexes.
- Supplier deactivation with pending orders → block new orders; allow fulfillment; UI warnings.

## Network & Port Alignment
- **Modern Supplier API (`api`)** – `http://localhost:3000/ai/v1/suppliers` for CRUD, pricing sync, and reporting endpoints.
- **Legacy Supermarket API** – `http://217.154.113.94:18080/api/supermarket/` (or `http://localhost:18080/api/supermarket/`) until migration completes.
- **Redis** – `redis://localhost:6379` backing supplier caches and queue orchestration.
- **PostgreSQL** – `postgresql://localhost:5432/zintli_dev` holding supplier, pricing, and audit data.

Document changes to any of these endpoints in the constitution and quickstarts before release.

