# Zintli Refactor: Task Lists by Section

Per-section task lists for the Django-to-FastAPI refactor and admin web interface. Execute Phase 0 (foundation) first, then sections in the order given in the plan.

---

## Phase 0: Foundation

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 0.1 | Create FastAPI project (app, config, logging, middleware) | Backend | e.g. `app/`, `core/`, `config.py` |
| 0.2 | Add SQLAlchemy + Alembic; baseline schema from current DB | Backend | No Prisma migrations after baseline |
| 0.3 | Implement JWT auth (login, refresh, logout) in FastAPI | Backend | Match current token semantics |
| 0.4 | Implement RBAC middleware (org/location/role) | Backend | Depends on 0.3 |
| 0.5 | Create admin web scaffold (SPA, router, auth store, API client, layout) | Web | Framework TBD (React/Vue/etc.) |
| 0.6 | Web login page and token handling vs FastAPI | Web | Depends on 0.3, 0.5 |

---

## 1. Ingredients

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 1.1 | FastAPI: Product/Ingredient model and repository (align to current Prisma schema) | Backend | Table/products or ingredients |
| 1.2 | FastAPI: GET list (org-scoped, search, category filter), GET by id | Backend | Pagination optional |
| 1.3 | FastAPI: POST create, PUT update, DELETE (soft/hard per current behaviour) | Backend | Validation via Pydantic |
| 1.4 | FastAPI: Units list/create if not in Phase 0 | Backend | Or in-memory then DB later |
| 1.5 | Web: Ingredients list page (table, search, filters, link to detail) | Web | Uses 1.2 |
| 1.6 | Web: Ingredient detail page (view, edit, delete) | Web | Uses 1.2, 1.3 |
| 1.7 | Web: Create ingredient page/form | Web | Uses 1.3 |
| 1.8 | Web: Nav entry for Ingredients | Web | Sidebar/top nav |

---

## 2. User management

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 2.1 | FastAPI: User list (org-scoped, optional role/location filter) | Backend | Exclude password hash |
| 2.2 | FastAPI: GET user by id, PUT update (profile, role, locations, is_active) | Backend | RBAC: who can edit whom |
| 2.3 | FastAPI: POST create user (email, name, role, org, locations), invite or set password | Backend | Align with current behaviour |
| 2.4 | FastAPI: Password reset flow (request + reset by token) if not in Phase 0 | Backend | Email integration |
| 2.5 | Web: Users list page (table, filters, link to detail) | Web | Uses 2.1 |
| 2.6 | Web: User detail page (view, edit role/locations, deactivate) | Web | Uses 2.2 |
| 2.7 | Web: Create user page/form | Web | Uses 2.3 |
| 2.8 | Web: Nav entry for User management | Web | Role-based visibility |

---

## 3. Recipes

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 3.1 | FastAPI: Recipe model and repository (with recipe_ingredients, instructions) | Backend | Align to Prisma schema |
| 3.2 | FastAPI: GET list (org/location, search), GET by id with ingredients/instructions | Backend | |
| 3.3 | FastAPI: POST create, PUT update (with version for optimistic lock), DELETE | Backend | Return 409 on version conflict |
| 3.4 | FastAPI: Costing calculation (from ingredient prices) if applicable | Backend | Endpoint or computed field |
| 3.5 | Web: Recipes list page (table, search, location filter, link to detail) | Web | Uses 3.2 |
| 3.6 | Web: Recipe detail page (view, edit, delete) | Web | Uses 3.2, 3.3 |
| 3.7 | Web: Create/edit recipe form (ingredients picker, quantities, units, instructions) | Web | Uses 3.3, ingredients API |
| 3.8 | Web: Nav entry for Recipes | Web | |

---

## 4. Reports

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 4.1 | FastAPI: Define report types (cost, variance, supplier, etc.) and params (org, location, date range) | Backend | Align to current report logic |
| 4.2 | FastAPI: Endpoints for each report (e.g. GET /reports/cost, /reports/supplier-performance) | Backend | Return JSON; optional export format |
| 4.3 | FastAPI: Export (CSV/Excel) if required | Backend | Same data, different format |
| 4.4 | Web: Reports landing page (list of report types, links or filters) | Web | Uses 4.2 |
| 4.5 | Web: Report run page (params, run, table/chart display) | Web | Uses 4.2 |
| 4.6 | Web: Export button/link | Web | Uses 4.3 |
| 4.7 | Web: Nav entry for Reports | Web | |

---

## 5. Orders

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 5.1 | FastAPI: Order model and repository (order lines, status, supplier, location) | Backend | Align to Prisma |
| 5.2 | FastAPI: GET list (org/location, status, date), GET by id | Backend | |
| 5.3 | FastAPI: POST create, PUT update (status, lines), DELETE or cancel | Backend | |
| 5.4 | Web: Orders list page (table, filters, link to detail) | Web | Uses 5.2 |
| 5.5 | Web: Order detail page (view, edit status, edit lines) | Web | Uses 5.2, 5.3 |
| 5.6 | Web: Create order page/form (supplier, location, lines) | Web | Uses 5.3, suppliers, products |
| 5.7 | Web: Nav entry for Orders | Web | |

---

## 6. Suppliers

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 6.1 | FastAPI: Supplier model and repository; supplier accounts (per location) | Backend | Align to Prisma |
| 6.2 | FastAPI: GET list (org), GET by id with accounts | Backend | |
| 6.3 | FastAPI: POST create, PUT update, DELETE | Backend | |
| 6.4 | FastAPI: Supplier account CRUD (per location) if separate | Backend | |
| 6.5 | Web: Suppliers list page (table, search, link to detail) | Web | Uses 6.2 |
| 6.6 | Web: Supplier detail page (view, edit, accounts by location) | Web | Uses 6.2, 6.3, 6.4 |
| 6.7 | Web: Create supplier page/form | Web | Uses 6.3 |
| 6.8 | Web: Nav entry for Suppliers | Web | |

---

## 7. Settings

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 7.1 | FastAPI: Org profile GET/PUT (current org for user) | Backend | May already exist from Phase 0 |
| 7.2 | FastAPI: Locations list for org; location GET/PUT for allowed locations | Backend | |
| 7.3 | FastAPI: Current user profile GET/PUT (name, preferences) | Backend | |
| 7.4 | Web: Settings layout (tabs or sidebar: Org, Locations, Profile, Preferences) | Web | |
| 7.5 | Web: Organization settings page | Web | Uses 7.1 |
| 7.6 | Web: Locations sub-page (list, edit name/address) | Web | Uses 7.2 |
| 7.7 | Web: Profile and preferences page | Web | Uses 7.3 |
| 7.8 | Web: Nav entry for Settings | Web | |

---

## 8. Dashboard

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 8.1 | FastAPI: Dashboard aggregates (counts: recipes, orders, users; recent activity; key metrics) | Backend | Lightweight endpoints |
| 8.2 | Web: Dashboard page (cards, links to sections, simple charts if needed) | Web | Uses 8.1 |
| 8.3 | Web: Dashboard as default post-login route | Web | |
| 8.4 | Web: Nav entry for Dashboard (home) | Web | |

---

## 9. Admin web interface (admin-only)

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 9.1 | FastAPI: Organizations CRUD (if multi-tenant or super-admin) | Backend | Scope to role |
| 9.2 | FastAPI: Locations CRUD under org | Backend | Often same as 7.2, ensure consistent |
| 9.3 | FastAPI: Roles list and assign to user | Backend | May already exist from User management |
| 9.4 | Web: Admin area (route guard: ops_manager or admin only) | Web | |
| 9.5 | Web: Organizations list/detail/create/edit (if applicable) | Web | Uses 9.1 |
| 9.6 | Web: Locations management (all orgs or current org) | Web | Uses 9.2 |
| 9.7 | Web: Roles management (list, assign to users) | Web | Uses 9.3, 2.x |
| 9.8 | Web: System config page (read-only or minimal settings) | Web | Optional |
| 9.9 | Web: Nav entry for Admin (visible only to allowed roles) | Web | |

---

## 10. Mobile cutover and legacy removal (Phase 2)

| # | Task | Owner | Notes |
|---|------|--------|--------|
| 10.1 | Mobile: Point API base URL to FastAPI; remove Django endpoint constants | Mobile | |
| 10.2 | Mobile: Replace `djangoRequest` usage with single API client calling FastAPI | Mobile | Per domain (auth, food, recipes, etc.) |
| 10.3 | Mobile: Adjust request/response shapes to match FastAPI OpenAPI | Mobile | |
| 10.4 | Remove Express API from repo and deployment | Backend/DevOps | |
| 10.5 | Remove Django from repo and deployment; archive or delete `.archive/zintli/` | Backend/DevOps | |
| 10.6 | Update docker-compose, nginx, and docs for FastAPI + admin web only | DevOps | |

---

## Summary

- **Phase 0:** 6 tasks (foundation).
- **Section 1–9:** ~8–9 tasks each (backend + web + nav).
- **Phase 2:** 6 tasks (mobile cutover and removal).

Total is on the order of 75–85 discrete tasks. Use this list in your issue tracker or project board; each row can be one ticket with the section name as epic or label.
