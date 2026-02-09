# Zintli FastAPI Backend

Single FastAPI service with JWT auth, using existing PostgreSQL (Prisma-managed schema). Serves the admin web app and (after Phase 2) the mobile app.

## Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env
# Edit .env: set DATABASE_URL to your Postgres (e.g. postgresql://user:pass@localhost:5432/zintli_dev)
```

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

- API: http://localhost:8018
- OpenAPI docs: http://localhost:8018/api/docs
- Health: http://localhost:8018/health

## Implemented modules

All routes are under `/api/v1`. See **docs/API-FASTAPI-MODULES.md** for the full endpoint reference.

| Module | Prefix | Description |
|--------|--------|-------------|
| Auth | `/auth` | Login, refresh, logout, me |
| Users | `/users` | List, get, create, update; roles and locations for dropdowns |
| Ingredients | `/ingredients` | Products CRUD, units, catalogue export/import (CSV) |
| Recipes | `/recipes` | CRUD with ingredients/instructions (JSON), versioning |
| Shopping lists | `/shopping-lists` | Lists CRUD and list items (add, update, delete, check) |

Protected routes require `Authorization: Bearer <accessToken>`. Responses use camelCase where consumed by the web client.

## Database

Uses existing Prisma-managed PostgreSQL schema. No Alembic migrations; tables expected: `users`, `sessions`, `roles`, `organizations`, `locations`, `user_location_assignments`, `products`, `recipes`, `shopping_lists`, `shopping_list_items`, `suppliers`, `supplier_accounts`, etc.

If the suppliers API returns 500 (e.g. "relation \"suppliers\" does not exist"), create the tables with:

```bash
psql "$DATABASE_URL" -f backend/migrations/001_locations_created_by.sql
psql "$DATABASE_URL" -f backend/migrations/002_suppliers_tables.sql
```

If adding a supplier account returns 500 (`operator does not exist: text = uuid`), the `supplier_accounts.location_id` column is still TEXT. Align it with the model with:

```bash
psql "$DATABASE_URL" -f backend/migrations/005_supplier_accounts_location_id_uuid.sql
```
