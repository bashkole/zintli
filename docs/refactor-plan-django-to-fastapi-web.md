# Zintli Refactor Plan: Django to FastAPI and Admin Web Interface

## 1. Overview

This plan replaces the current mixed backend (Express + legacy Django) with a single **FastAPI** service and adds an **admin web interface** with authentication. The mobile app will consume the FastAPI API; Django and Express are removed from production.

## 2. Principles

- **Single API:** One FastAPI application is the only backend for web and mobile.
- **Incremental delivery:** Build FastAPI and web in sections (auth first, then ingredients, recipes, users, etc.) so progress is shippable.
- **Contract-first:** Define OpenAPI (or equivalent) for new endpoints; align mobile and web to the same contract.
- **Data continuity:** Use existing PostgreSQL; migrate schema ownership from Prisma to Alembic (or equivalent) with a clear, reversible migration path.

## 3. Phases

### Phase 0: Foundation (before feature sections)

- **0.1** Create FastAPI project layout (app, config, DB connection, logging, middleware).
- **0.2** Set up SQLAlchemy + Alembic; produce initial schema from current Prisma state (or export DDL and adapt) so FastAPI owns migrations from here on.
- **0.3** Implement JWT auth in FastAPI (login, refresh, logout) and optional Redis for refresh tokens if needed.
- **0.4** Implement RBAC middleware (organization/location/role) and dependency injection for current user/scope.
- **0.5** Create admin web app scaffold (SPA, routing, auth store, API client, layout with nav).
- **0.6** Implement web login page and token handling; connect to FastAPI auth endpoints.

**Exit criteria:** FastAPI runs locally with DB and auth; admin web login works against FastAPI; no Django/Express required for auth flow.

**Phase 0 implementation (2025-02-06):** Done. FastAPI backend in `backend/` (config, SQLAlchemy models for User/Session/Role/Organization/Location, JWT login/refresh/logout, `GET /api/v1/auth/me`). Admin web in `web/` (Vite + React + TypeScript, login page, dashboard, sidebar layout, auth context, proxy to backend). Docker Compose includes `backend` service on port 8018. Alembic not added yet; app uses existing Prisma schema.

---

### Phase 1: Core domain and admin sections

Deliver backend + web for one section at a time; order below respects data dependencies and value.

| Order | Section        | Backend focus (FastAPI)                    | Web focus (admin UI)                          |
|-------|----------------|--------------------------------------------|-----------------------------------------------|
| 1     | **User management** | Users CRUD, list by org, roles, location assignments, password reset | Users list/detail/create/edit, role/location assignment |
| 2     | **Ingredients**    | Products/food CRUD, list by org, units, equivalents/form factors if used | Ingredients list/detail/create/edit, units, search/filter |
| 3     | **Recipes**        | Recipes CRUD, recipe-ingredients, costing, versioning (optimistic lock) | Recipe list/detail/create/edit, ingredient picker, costing display |
| 4     | **Suppliers**     | Suppliers CRUD, supplier accounts per location                         | Supplier list/detail/create/edit, accounts by location |
| 5     | **Orders**        | Orders CRUD, list by org/location, status, line items                 | Order list/detail/create/edit, status, basic history |
| 6     | **Reports**       | Report endpoints (cost, variance, supplier, etc.) and export           | Reports list/run/export, filters by org/location/date |
| 7     | **Settings**      | Org/location/profile/preferences APIs already used by other sections  | Settings pages: org, locations, profile, preferences |
| 8     | **Dashboard**      | Aggregation endpoints (counts, recent activity, key metrics)          | Dashboard page: cards, links to sections, simple charts |
| 9     | **Admin**         | Org/location/role CRUD for super-admin or ops_manager                 | Admin pages: manage orgs, locations, roles, system config |

Each section phase includes:
- FastAPI routes, services, and DB access for that domain.
- Admin web pages and navigation entry.
- Optional: mobile client updates to use FastAPI for that domain (or batch mobile cutover in a later phase).

---

### Phase 2: Mobile cutover and legacy removal

- **2.1** Switch mobile app to use only FastAPI base URL; remove `djangoRequest` and Django endpoint constants; use single API client where possible.
- **2.2** Remove Express API and Django from deployment; remove legacy route aliases and proxy logic from codebase.
- **2.3** Archive or delete `.archive/zintli/` (Django) and Express-specific code; update docs and runbooks.

**Exit criteria:** Mobile works end-to-end on FastAPI; only FastAPI + admin web + DB + Redis (if used) in production.

---

### Phase 3: Cleanup and hardening

- **3.1** OpenAPI doc and contract tests; align all clients to contract.
- **3.2** NFR checks (latency, errors, security headers); fix critical gaps.
- **3.3** Update architecture and deployment docs; remove references to Django and Express.

## 4. Section dependency order (summary)

```
Phase 0 (auth + scaffold)
    -> User management (needed for “who is logged in” and admin)
    -> Ingredients (needed for recipes)
    -> Recipes (depends on ingredients, users)
    -> Suppliers (optional for recipes/costing)
    -> Orders (can depend on suppliers, locations)
    -> Reports (depends on recipes, orders, etc.)
    -> Settings (org/location/profile)
    -> Dashboard (depends on other sections for metrics)
    -> Admin (org/location/role management)
```

## 5. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Schema drift between Prisma and new migrations | Freeze Prisma migrations; export current DB state; Alembic baseline and go forward from there. |
| Mobile breakage during cutover | Feature flags or config switch for API base URL; test mobile against FastAPI before removing Express. |
| Scope creep in admin web | Stick to section list (Ingredients, Recipes, Users, Reports, Orders, Suppliers, Settings, Dashboard, Admin); defer “nice-to-have” screens to later. |

## 6. Success criteria

- No Django or Express in production.
- One FastAPI service serving mobile and admin web.
- Admin web: login + all nine sections (Ingredients, User management, Recipes, Reports, Orders, Suppliers, Settings, Dashboard, Admin) implemented and usable.
- Mobile app fully on FastAPI with no Django code paths.
- Documentation and deployment reflect the new stack.

## 7. Documentation

- **Current FastAPI API (modules and endpoints):** [docs/API-FASTAPI-MODULES.md](API-FASTAPI-MODULES.md)
- **Backend setup and modules:** [backend/README.md](../backend/README.md)
- **Web setup and implemented sections:** [web/README.md](../web/README.md)
- **Task breakdown by section:** [docs/refactor-tasks-by-section.md](refactor-tasks-by-section.md)

---

**Document version:** 1.0  
**Last updated:** 2025-02-06
