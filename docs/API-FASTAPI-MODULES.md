# FastAPI Backend – Modules and Endpoints

**Base URL:** `/api/v1`  
**Auth:** All endpoints below except `POST /auth/login` and `POST /auth/refresh` require `Authorization: Bearer <accessToken>`.  
**Date:** 2025-02

---

## 1. Auth (`/api/v1/auth`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login` | Login with `{ "email", "password" }`. Returns user + tokens. |
| POST | `/auth/refresh` | Refresh with `{ "refreshToken" }`. Returns new tokens. |
| POST | `/auth/logout` | Logout with `{ "refreshToken" }`. |
| GET | `/auth/me` | Current user (requires Bearer token). |

---

## 2. Users (`/api/v1/users`)

Org-scoped. Query: `search`, `role`, `includeInactive`, `page`, `limit`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | List users (org). |
| GET | `/users/roles` | List roles for dropdown. |
| GET | `/users/locations` | List locations for dropdown. |
| GET | `/users/{user_id}` | Get user by id. |
| POST | `/users` | Create user (body: email, password, first_name, last_name, role_id, locationIds, phone). |
| PUT | `/users/{user_id}` | Update user (body: first_name, last_name, phone, is_active, role_id, locationIds). |

---

## 3. Ingredients (`/api/v1/ingredients`)

Products (ingredients) – org-scoped. Query: `search`, `category`, `includeInactive`, `page`, `limit`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/ingredients` | List products. |
| GET | `/ingredients/units` | List units (in-memory). |
| GET | `/ingredients/export/catalogue` | Export catalogue as CSV. Query: `includeInactive`. |
| POST | `/ingredients/import/catalogue` | Import catalogue from CSV (multipart `file`). |
| GET | `/ingredients/{product_id}` | Get product by id. |
| POST | `/ingredients` | Create product (body: name, description, category, sku, unit). |
| PUT | `/ingredients/{product_id}` | Update product (body: name, description, category, sku, unit, is_active). |
| DELETE | `/ingredients/{product_id}` | Delete product. |

---

## 4. Recipes (`/api/v1/recipes`)

Org-scoped. Query: `search`, `locationId`, `page`, `limit`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/recipes` | List recipes. |
| GET | `/recipes/{recipe_id}` | Get recipe with ingredients and instructions. |
| POST | `/recipes` | Create recipe (body: name, description, location_id, ingredients[], instructions[], servings, prep_time, cook_time, difficulty, tags, is_shared). |
| PUT | `/recipes/{recipe_id}` | Update recipe (body includes `version` for optimistic lock; 409 on conflict). |
| DELETE | `/recipes/{recipe_id}` | Delete recipe. |

---

## 5. Shopping lists (`/api/v1/shopping-lists`)

Org-scoped.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/shopping-lists` | List shopping lists. Query: `page`, `limit`. |
| GET | `/shopping-lists/{list_id}` | Get list with items (product names included). |
| POST | `/shopping-lists` | Create list (body: name, location_id). |
| PUT | `/shopping-lists/{list_id}` | Update list (body: name, location_id). |
| DELETE | `/shopping-lists/{list_id}` | Delete list. |
| GET | `/shopping-lists/{list_id}/items` | List items. |
| POST | `/shopping-lists/{list_id}/items` | Add item (body: product_id, quantity, unit, notes). |
| PUT | `/shopping-lists/{list_id}/items/{item_id}` | Update item (body: quantity, unit, notes, checked, sort_order). |
| DELETE | `/shopping-lists/{list_id}/items/{item_id}` | Delete item. |
| PATCH | `/shopping-lists/{list_id}/items/{item_id}/check` | Set checked. Query: `checked=true|false`. |

---

## 8. Reports (`/api/v1/reports`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/reports/types` | List report types (id, name, description). |
| GET | `/reports/summary` | Org summary counts (users, ingredients, recipes, suppliers, orders). |
| GET | `/reports/orders-summary` | Orders count by status (byStatus, total). |

---

## Response style

- JSON responses use **camelCase** for property names (e.g. `organizationId`, `createdAt`) where the web client expects it.
- List endpoints return `{ "itemsKey": [...], "pagination": { "page", "limit", "total", "pages" } }` (e.g. `products`, `recipes`, `shoppingLists`, `users`).

---

## Modules not yet implemented (FastAPI)

- **Reports** – Full report execution and export (types and summary are implemented).
- **Admin** – Super-admin org/location/role CRUD (optional; users/settings cover most needs).
