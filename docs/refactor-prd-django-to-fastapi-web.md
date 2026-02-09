# Zintli Refactor PRD: Django Removal, FastAPI Backend, Admin Web Interface

## 1. Intro, Project Analysis and Context

### 1.1 Existing Project Overview

**Analysis source:** IDE-based analysis of repo and docs.

**Current project state:**
- **Backend:** Node.js/Express API (port 3000) with Prisma ORM and PostgreSQL; legacy Django backend (archived in `.archive/zintli/`) was the original fork; mobile and some flows still reference Django-style endpoints and proxies.
- **Mobile:** React Native (Expo) app consuming both Express and Django-style APIs; config in `mobile/src/config/api.ts` and `backend-api.ts` with `djangoRequest()`, legacy path aliases (`/api/site/`, `/api/space/`, `/api/food/`, etc.).
- **Web:** No dedicated admin web app; architecture doc mentions "React.js for web" and "Admin Web" on port 3001 but no `web/` app in current tree.
- **Data:** PostgreSQL (Prisma schema in `api/prisma/schema.prisma`) with Users, Organizations, Locations, Roles, Recipes, Products/Ingredients, Suppliers, Orders, Deliveries, Invoices, Reports, etc. Django schema exists only in archive.

### 1.2 Goals and Background Context

**Goals**
- Remove all Django dependency and legacy Django code paths from the product.
- Replace the current backend (Express + any Django proxy) with a single **FastAPI** service (Python) as the canonical API.
- Introduce a **web admin interface** with authentication to manage: ingredients, recipes, users, reports, orders, suppliers, settings, dashboard, and admin functions.
- Align the stack on a clear, maintainable set of technologies (FastAPI, one DB, one API surface for mobile and web).

**Background**
The project originated as a fork with Django. Running two backends (Express + Django), Django-style aliases, and proxy logic has led to a poor execution and a fragmented technology set. Consolidating on FastAPI and adding a proper admin web UI will simplify operations, onboarding, and feature work while delivering a single front end for desktop administration.

### 1.3 Change Log

| Date       | Version | Description                    | Author |
|------------|---------|--------------------------------|--------|
| 2025-02-06 | 1.0     | Initial refactor PRD created   | —      |

---

## 2. Requirements

### 2.1 Functional Requirements

**Backend (FastAPI)**
- **FR-B1:** The system shall expose a single REST (or REST+OpenAPI) API for all client use cases (mobile app, admin web).
- **FR-B2:** The system shall support JWT-based authentication (access + refresh) and session/logout behaviour equivalent to current Express auth.
- **FR-B3:** The system shall support organization-scoped and role-based access (operations_manager, procurement_team, location_manager) consistent with current roles.
- **FR-B4:** The system shall provide CRUD and list endpoints for: users, organizations, locations, roles, ingredients (food/products), units, recipes, suppliers, supplier accounts, orders, and reports as needed by the admin web and mobile.
- **FR-B5:** The system shall support password reset and email flows (or integration points) where they exist today.
- **FR-B6:** The system shall persist data in PostgreSQL; schema and behaviour shall remain compatible with current product capabilities (multi-tenant by organization, locations, etc.).

**Admin Web Interface**
- **FR-W1:** The admin web shall provide a login screen and authenticated session (JWT) against the FastAPI backend.
- **FR-W2:** The admin web shall provide management UIs for: **Ingredients**, **Recipes**, **User management**, **Reports**, **Orders**, **Suppliers**, **Settings**, **Dashboard**, and **Admin** (e.g. org/location/role management, system settings).
- **FR-W3:** The admin web shall enforce role-based visibility and actions (e.g. operations_manager vs location_manager) where applicable.
- **FR-W4:** The admin web shall support at least one organization and multiple locations; users can switch or scope by location where the API supports it.
- **FR-W5:** The admin web shall provide a dashboard with high-level metrics and navigation to the main management sections.

### 2.2 Non-Functional Requirements

- **NFR1:** API response times and availability targets shall match or improve on current (e.g. &lt;3s response, 99% uptime as per existing NFRs where applicable).
- **NFR2:** The admin web shall be responsive (desktop and tablet) and accessible (WCAG AA where required by policy).
- **NFR3:** Secrets (DB, JWT, email) shall be configuration-driven; no hardcoded credentials.
- **NFR4:** Deployment shall be container-friendly (Docker); single API service to run behind existing reverse proxy.

### 2.3 Compatibility Requirements

- **CR1:** Mobile app shall continue to work against the new API; endpoint paths and request/response shapes shall be migrated or adapted with a clear contract (e.g. OpenAPI) and client updates.
- **CR2:** PostgreSQL shall remain the system of record; migration from current Prisma-managed schema to FastAPI-managed schema (e.g. SQLAlchemy/Alembic) shall be defined and reversible where possible.
- **CR3:** Admin web UI shall be consistent in look-and-feel and navigation; design system or component approach shall be documented.
- **CR4:** Existing integrations (e.g. email, future external APIs) shall be reimplemented or wired into FastAPI without requiring Django.

---

## 3. User Interface (Admin Web) Goals

- **Integration:** New admin web is the primary desktop UI; no existing web app to integrate with. It should feel consistent across sections (ingredients, recipes, users, reports, orders, suppliers, settings, dashboard, admin).
- **Screens:** Login; Dashboard; Ingredients (list/detail/create/edit); Recipes (list/detail/create/edit); User management (list/detail/create/edit, roles, locations); Reports (list/run/export); Orders (list/detail/create/edit); Suppliers (list/detail/create/edit, accounts); Settings (org, locations, profile, preferences); Admin (organizations, locations, roles, system config).
- **Consistency:** Shared layout (sidebar/top nav), shared components (tables, forms, buttons, modals), and clear section-to-section navigation.

---

## 4. Technical Constraints and Integration

- **Current stack:** Node 18+, Express, Prisma, PostgreSQL, Redis, React Native (Expo), TypeScript. Legacy Django in `.archive/`.
- **Target stack (backend):** Python 3.11+, FastAPI, SQLAlchemy 2.x + Alembic (or equivalent), PostgreSQL, Redis (if still used for sessions/cache). Pydantic for request/response and OpenAPI.
- **Target stack (admin web):** React or Vue or SPA of choice (TypeScript), JWT in memory or httpOnly cookie, same API base URL as mobile.
- **Database:** One PostgreSQL instance; schema ownership moves from Prisma to Alembic (or similar). Migration path from current Prisma schema to new schema must be documented and tested.
- **API:** Single OpenAPI surface; legacy path aliases (`/api/site/`, `/api/space/`, `/api/food/`, etc.) either replaced by canonical paths or implemented in FastAPI for a transition period.
- **Deployment:** Docker Compose (or existing reverse proxy) fronts one FastAPI service and one admin web static build; no Node API or Django in production.

---

## 5. Scope of This PRD

This PRD covers:
- Removing Django and Express as production backends.
- Delivering one FastAPI backend and one admin web interface with authentication and the sections listed above.
- Migration and compatibility requirements for mobile and data.

It does not prescribe the exact front-end framework for the admin web (React vs Vue etc.) or low-level implementation details; those are left to the plan and task lists.

---

**Document version:** 1.0  
**Last updated:** 2025-02-06
