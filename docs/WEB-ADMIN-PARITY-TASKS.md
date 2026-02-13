# Web Admin Parity – Task List

Derived from [WEB-ADMIN-PARITY-PLAN.md](./WEB-ADMIN-PARITY-PLAN.md). Use this file to track implementation progress.

---

## Phase 1: Foundation & Documentation

- [ ] **1.1** Create and maintain WEB-ADMIN-PARITY-TASKS.md (this file)
- [ ] **1.2** Document API contracts: ingredients, recipes, suppliers, locations, reports
  - [ ] Create docs/api-contracts.md
  - [ ] Map web client fields to backend schema
  - [ ] Map mobile API calls to same endpoints
- [ ] **1.3** Update web/README.md with "Feature parity with mobile" section
  - [ ] Link to WEB-ADMIN-PARITY-PLAN.md
  - [ ] Add current parity status (from plan matrix)
- [ ] **1.4** Document BMad Orchestrator workflow for web-parity
  - [ ] Which agents to use (dev, pm, ux-expert)
  - [ ] When to run *plan-status

---

## Phase 2: Sites / Locations CRUD

- [x] **2.1** Implement LocationsListPage
  - [ ] List locations (sites) for current org
  - [ ] Filter by active/inactive
  - [ ] Link to create, edit, delete
- [x] **2.2** Implement CreateLocationPage
  - [x] Form: name, address
  - [x] Use locations API create endpoint
- [x] **2.3** Implement EditLocationPage
  - [x] Edit location (name, address, isActive)
  - [x] Delete with confirmation
- [x] **2.4** Add routes: /locations, /locations/new, /locations/:id/edit
- [x] **2.5** Add "Sites" to Layout nav
- [x] **2.6** Add Sites link from AdminPage and SettingsPage

---

## Phase 3: Settings & Organization

- [ ] **3.1** SettingsPage: add "Sites & Locations" link
  - [ ] Navigate to /locations
- [ ] **3.2** Organization settings: add type, country (if backend supports)
  - [ ] Check backend settings/organization schema
  - [ ] Add form fields if available
- [ ] **3.3** Settings: optional "Manage Organizations" for multi-org
  - [ ] Defer if single-org only

---

## Phase 4: Supplier Enhancement

- [ ] **4.1** SupplierDetailPage: supplier accounts
  - [ ] Display accounts list (location, account number, barcode)
  - [ ] Add account flow (modal or page)
  - [ ] Edit/delete account
- [ ] **4.2** SupplierDetailPage: opening hours
  - [ ] Display opening_hours if present
  - [ ] Edit form if API supports
- [ ] **4.3** SupplierDetailPage: barcode display
  - [ ] Show account barcode (text/QR-style, no camera)

---

## Phase 5: Reports Parity

- [ ] **5.1** ReportsPage: add site/location filter dropdown
- [ ] **5.2** ReportsPage: cost summary (if backend endpoint exists)
- [ ] **5.3** ReportsPage: expense analytics (if backend endpoint exists)
- [ ] **5.4** ReportsPage: implement cost and supplier report types
  - [ ] Replace "coming soon" with actual report execution
  - [ ] Display results in table/chart

---

## Phase 6: UX & Form Parity

- [ ] **6.1** Ingredient forms: audit all fields vs API
  - [x] preferred_unit (done)
  - [ ] barcode (in use, not UPC)
  - [ ] Confirm pack_size, cost_per_pack, nutritional_info, package_variants
- [ ] **6.2** Recipe forms: audit org/location flow
  - [x] Org displayed, location required (done)
  - [ ] Ingredients load by org (done)
- [ ] **6.3** Add "Add recipe to shopping" flow (optional)
  - [ ] New route or modal to add recipe ingredients to a shopping list

---

## Phase 7: Admin & Dashboard

- [ ] **7.1** AdminPage: manage-organization style view
  - [ ] Users count + list link
  - [ ] Sites count + list link
  - [ ] Suppliers count + list link
  - [ ] Shopping lists count + list link
  - [ ] Recipes count + list link
- [ ] **7.2** DashboardPage: align with mobile dashboard
  - [ ] Define mobile dashboard content
  - [ ] Replicate cards/sections on web

---

## Completed (Pre-Plan)

- [x] Recipe create: org + location required, ingredients by org
- [x] Ingredient create/edit: preferred_unit field
- [x] Backend: org_id_eq cast for TEXT/UUID compatibility (500 fixes)
- [x] Web container: Dockerfile.dev with HMR file watcher

---

## How to Use This List

1. Pick a phase; complete all tasks in order where dependencies exist.
2. Check off tasks as done; update WEB-ADMIN-PARITY-PLAN.md status if needed.
3. Run `*plan-status` (BMad Orchestrator) to report progress.
4. Create GitHub issues or similar from unchecked tasks for sprint planning.
