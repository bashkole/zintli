# Web Admin Parity Plan

**Purpose:** Align the web admin management interface with the mobile app feature set, methodically and with documentation.

**Status:** Planning
**Last updated:** 2025-02

---

## 1. Executive Summary

The web admin (React/Vite) and mobile app (Expo/React Native) share the same FastAPI backend but have diverged in features and UX. This plan defines phases and tasks to bring web admin to parity with mobile, using a structured approach and coordinating the team via BMad Method.

---

## 2. Feature Parity Matrix

### 2.1 Navigation Structure

| Area | Mobile | Web | Gap |
|------|--------|-----|-----|
| Dashboard | Tabs: index | Layout nav | Aligned |
| Recipes | Tab | Nav | Aligned |
| Ingredients | Tab | Nav | Aligned |
| Shopping | Tab | Nav | Aligned |
| Orders | Tab | Nav | Aligned |
| Suppliers | Tab | Nav | Aligned |
| Reports | Tab | Nav | Aligned |
| Settings | Tab | Nav | Aligned |
| Admin | (via Settings) | Nav: Admin | Web has dedicated Admin |
| Users | Auth modal | Nav | Aligned |
| Organizations | Auth modal | Missing | Web: single-org context only |
| Sites / Locations | Auth modal | Missing | Web: no Sites CRUD page |
| Organization Settings | Standalone | Settings tab | Partial (web has org name/logo, not type/country) |

### 2.2 Screen-by-Screen Parity

| Mobile Screen | Web Equivalent | Status | Notes |
|---------------|-----------------|--------|-------|
| `(tabs)/index` | DashboardPage | Partial | Web has placeholder; mobile has dashboard |
| `(tabs)/recipes` | RecipesListPage | Aligned | Both list/search/filter |
| `create-recipe` | CreateRecipePage | Fixed | Org/location flow fixed |
| `edit-recipe` | EditRecipePage | Aligned | |
| `recipe-detail` | RecipeDetailPage | Aligned | Org/location shown |
| `(tabs)/ingredients` | IngredientsListPage | Aligned | |
| `create-ingredient` | CreateIngredientPage | Fixed | preferred_unit added |
| `edit-ingredient` | IngredientDetailPage | Fixed | preferred_unit added |
| `(tabs)/shopping` | ShoppingListListPage | Aligned | |
| `shopping-list-detail` | ShoppingListDetailPage | Aligned | |
| `add-recipe-to-shopping` | N/A | Missing | Mobile-only: add recipe items to list |
| `(tabs)/orders` | OrdersListPage | Exists | Verify full parity |
| `(tabs)/suppliers` | SuppliersListPage | Exists | Verify full parity |
| `supplier-detail` | SupplierDetailPage | Partial | Mobile: accounts, barcode overlay, opening hours |
| `add-supplier-account` | N/A | Missing | Web: no add-account flow |
| `manage-supplier-account` | N/A | Missing | Web: no account manage flow |
| `supplier-performance` | N/A | Missing | Web: no performance view |
| `(tabs)/reports` | ReportsPage | Partial | Mobile: cost summary, expense analytics, site filter; Web: orders only |
| `(tabs)/settings` | SettingsPage | Partial | Web: org+profile; Mobile: org, users, sites, org-settings, dark mode, profile |
| `manage-organization` | AdminPage | Partial | Mobile: users/sites/suppliers/lists/recipes by org; Web: counts + links |
| `organization-settings` | SettingsPage (org tab) | Partial | Mobile: type, country; Web: name, domain, logo |
| `(auth)/organizations` | N/A | Missing | Web: single org only |
| `(auth)/sites` | N/A | Missing | Web: no Sites CRUD |
| `create-site` | N/A | Missing | |
| `edit-site` | N/A | Missing | |
| `(auth)/users` | UsersListPage | Aligned | |
| `profile` | SettingsPage (profile tab) | Aligned | |
| `deliveries` | N/A | Missing | Web: no deliveries |
| `region-tax-management` | N/A | Missing | Web: no tax regions |
| `barcode-scanner` | N/A | N/A | Mobile-only (camera) |

---

## 3. Data Model & API Alignment

### 3.1 Backend vs Frontend

- **Ingredients:** Use barcode (not UPC). preferred_unit, preferred_supplier_id, pack_size, cost_per_pack, nutritional_info, package_variants.
- **Recipes:** organization_id, location_id, ingredients, instructions. Location required for create.
- **Locations (Sites):** Backend `/api/v1/locations` and `/api/v1/users/locations` exist. Web has no Locations CRUD.
- **Suppliers:** Backend has accounts, opening_hours, color. Web SupplierDetailPage may be missing account management.

---

## 4. Phased Plan

### Phase 1: Foundation & Documentation (Week 1)

| ID | Task | Owner | Deliverable |
|----|------|-------|-------------|
| 1.1 | Create WEB-ADMIN-PARITY-TASKS.md from this plan | PM/Dev | Task list file |
| 1.2 | Document API contracts (ingredients, recipes, suppliers, locations, reports) | Dev | docs/api-contracts.md |
| 1.3 | Add web README section "Feature parity with mobile" and link to this plan | Dev | web/README.md |
| 1.4 | Set up BMad Orchestrator workflow for web-parity (*workflow-guidance) | PM | Process doc |

### Phase 2: Critical Missing Pages (Week 2)

| ID | Task | Owner | Dependencies |
|----|------|-------|--------------|
| 2.1 | **Sites / Locations CRUD** – List, create, edit, delete locations | Dev | 1.2 |
| 2.2 | **Locations route** – Add `/locations`, `/locations/new`, `/locations/:id`, `/locations/:id/edit` | Dev | 2.1 |
| 2.3 | **Nav** – Add "Sites" to Layout nav, link from Admin/Settings | Dev | 2.2 |

### Phase 3: Settings & Organization (Week 2–3)

| ID | Task | Owner | Notes |
|----|------|-------|-------|
| 3.1 | Settings: add "Sites & Locations" link (like mobile) | Dev | |
| 3.2 | Organization settings: add type, country if backend supports | Dev | Check API |
| 3.3 | Settings: add "Manage Organizations" entry for multi-org (if needed) | Dev | Optional for single-org |

### Phase 4: Supplier Enhancement (Week 3)

| ID | Task | Owner | Notes |
|----|------|-------|-------|
| 4.1 | SupplierDetailPage: add supplier accounts list and add/manage flows | Dev | Match mobile add-supplier-account, manage-supplier-account |
| 4.2 | SupplierDetailPage: add opening hours display/edit | Dev | If API supports |
| 4.3 | SupplierDetailPage: add barcode display (no scanner on web) | Dev | BarcodeDisplay equivalent |

### Phase 5: Reports Parity (Week 3–4)

| ID | Task | Owner | Notes |
|----|------|-------|-------|
| 5.1 | ReportsPage: add site/location filter | Dev | Match mobile SiteFilter |
| 5.2 | ReportsPage: add cost summary (if backend has endpoint) | Dev | Check backend |
| 5.3 | ReportsPage: add expense analytics (if backend has endpoint) | Dev | Check backend |
| 5.4 | Implement cost and supplier reports (from report types) | Dev | Backend already has cost, orders, suppliers |

### Phase 6: UX & Form Parity (Week 4)

| ID | Task | Owner | Notes |
|----|------|-------|-------|
| 6.1 | Ingredient forms: confirm all fields match API (barcode, tax, pack, etc.) | Dev | Done: preferred_unit |
| 6.2 | Recipe forms: confirm org/location flow and ingredient scope | Dev | Done: org, location required |
| 6.3 | Add "Add recipe to shopping" flow on web (optional) | Dev | Match mobile add-recipe-to-shopping |

### Phase 7: Admin & Manage Organization (Week 4–5)

| ID | Task | Owner | Notes |
|----|------|-------|-------|
| 7.1 | AdminPage: add manage-organization style view (users, sites, suppliers, lists, recipes) | Dev | Match mobile manage-organization |
| 7.2 | Dashboard: align with mobile dashboard content | Dev | |

---

## 5. Task List (Actionable)

See [WEB-ADMIN-PARITY-TASKS.md](./WEB-ADMIN-PARITY-TASKS.md) for the detailed, checkbox-style task list derived from this plan.

---

## 6. Documentation Requirements

| Document | Purpose |
|----------|---------|
| WEB-ADMIN-PARITY-PLAN.md (this file) | Master plan and parity matrix |
| WEB-ADMIN-PARITY-TASKS.md | Granular task list with acceptance criteria |
| docs/api-contracts.md | API field mappings (web/mobile/backend) |
| web/README.md | Setup, dev, and parity status |

---

## 7. BMad Orchestrator Integration

- Use `*plan` to create/update the workflow plan.
- Use `*agent dev` for implementation tasks.
- Use `*agent pm` for task breakdown and prioritization.
- Use `*agent ux-expert` for UX alignment between web and mobile.
- Use `*plan-status` to track progress.

---

## 8. Success Criteria

- [ ] Web admin has Sites CRUD (list, create, edit, delete).
- [ ] Web reports support site filter and cost/expense data (where backend allows).
- [ ] Web supplier detail includes accounts and opening hours.
- [ ] Settings mirrors mobile (org, profile, sites link).
- [ ] Ingredient and recipe forms reflect API fields (barcode, org, location).
- [ ] Documentation is updated and linked from web README.
