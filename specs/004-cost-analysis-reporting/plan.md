# Implementation Plan: Cost Analysis & Reportingc

**Branch**: `004-cost-analysis-reporting` | **Date**: 2024-12-19 | **Spec**: `/specs/004-cost-analysis-reporting/spec.md`
**Input**: Feature specification from `/specs/004-cost-analysis-reporting/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Deliver real-time recipe costing, supplier price tracking/comparison, CSV-based sales/stock uploads for profitability and reconciliation, and multi-location cost reporting. Mobile-first UI consumes backend APIs with offline support for viewing costs and alerts. Contracts-first (OpenAPI), TDD, and strict data integrity.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: Node.js 18+, React Native 0.72+, React 18+  
**Primary Dependencies**: Express.js, PostgreSQL, Redis, Prisma, React Query, fast-csv, OpenAPI tooling  
**Storage**: PostgreSQL (recipe costs, prices, sales, stock, reports), Redis (caching, background queue keys)  
**Testing**: Jest, Supertest, RN Testing Library  
**Target Platform**: Mobile-first (iOS/Android) + Web admin  
**Project Type**: Mobile + API  
**Performance Goals**: P95 < 3s for report generation; uploads up to 10MB under 30s processing  
**Constraints**: Offline view of recent costs; GDPR; audit logging; multi-location scoping  
**Scale/Scope**: 10k+ recipes, 100k+ price records, 100+ concurrent users

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Mobile-First Architecture: PASS (mobile UI for analyses; offline view for key screens)
- Food Service Domain Expertise: PASS (recipe-centric costs, supplier prices, stock reconciliation)
- Data Integrity & Compliance: PASS (95%+ costing accuracy target, audit logs, GDPR)
- Offline-First Operations: PASS (read-only cost views offline; queued alerts)
- Multi-Location Governance: PASS (location-scoped data, RBAC)
- Test-First Development: PASS (contracts and tests before impl)
- Integration-Ready Architecture: PASS (OpenAPI, webhooks, exports)

## Project Structure

### Documentation (this feature)

```
specs/004-cost-analysis-reporting/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```
api/
├── src/
│   ├── models/           # recipeCost, supplierPrice, salesUpload, stockUpload, report
│   ├── services/         # costingService, priceService, uploadService, reportingService
│   ├── api/
│   │   ├── routes/       # costs, prices, uploads, reports
│   │   └── middleware/   # auth, rbac, validation, audit
│   └── jobs/             # async CSV processing
└── tests/
    ├── contract/
    ├── integration/
    └── unit/

mobile/
└── src/
    ├── screens/          # CostDashboard, RecipeCost, SupplierPrices, Reports
    ├── services/         # api, offline cache, sync
    └── components/       # charts, tables, upload UI
```

**Structure Decision**: Mobile + API. Async jobs for CSV processing; contracts-first APIs.

## Complexity Tracking

None identified.

