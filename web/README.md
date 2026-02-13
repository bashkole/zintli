# Zintli Admin Web

React (Vite + TypeScript) admin UI with Tailwind and shadcn-style components. Uses the FastAPI backend at `/api/v1`. There is no Django; the backend is FastAPI only.

## Setup

```bash
cd web
npm install
```

## Run (development)

With the FastAPI backend running (e.g. on port 8018):

```bash
npm run dev
```

- App: http://localhost:5173 (Vite default; file watcher / HMR enabled).
- API requests to `/api/*` are proxied to the backend (see `vite.config.ts`).

**Containerized (full stack):** From the repo root, `docker-compose up` builds and runs the web service (nginx serving the built SPA) and the backend. The web container exposes port 5173; nginx proxies `/api/` to the backend. Open http://localhost:5173 for the admin UI. After frontend changes, rebuild the web image: `docker-compose build web && docker-compose up -d web`.

## Build

```bash
npm run build
```

Output in `dist/`. Serve with any static host; ensure `/api` is proxied to the FastAPI backend.

## Implemented sections

| Route | Description |
|-------|-------------|
| `/login` | Login (email/password); tokens in localStorage |
| `/`, `/dashboard` | Dashboard placeholder |
| `/users`, `/users/new`, `/users/:id` | Users list, create, detail/edit |
| `/ingredients`, `/ingredients/new`, `/ingredients/:id` | Ingredients list, create, detail/edit; catalogue download/upload (CSV) |
| `/recipes`, `/recipes/new`, `/recipes/:id`, `/recipes/:id/edit` | Recipes list, create, detail, edit (with ingredient picker and instructions) |
| `/shopping`, `/shopping/new`, `/shopping/:id` | Shopping lists list, create, detail (items, add/remove/check) |

Suppliers, Orders, Reports, Settings, and Admin pages exist; some features differ from the mobile app. See **Feature parity with mobile** below.

## Feature parity with mobile

The web admin and mobile app share the same backend but have diverged. A structured plan and task list align the two:

- **Plan:** [docs/WEB-ADMIN-PARITY-PLAN.md](../docs/WEB-ADMIN-PARITY-PLAN.md) – parity matrix, phases, success criteria
- **Tasks:** [docs/WEB-ADMIN-PARITY-TASKS.md](../docs/WEB-ADMIN-PARITY-TASKS.md) – actionable checklist

Use `@bmad-orchestrator` and `*plan-status` to coordinate the team and track progress.

## Stack

- Vite, React 18, TypeScript
- React Router
- Tailwind CSS, shadcn-style UI (`components/ui/`: Button, Input, Card, Table, Label)
- API client and auth context in `src/api/client.ts` and `src/contexts/AuthContext.tsx`

API reference: **docs/API-FASTAPI-MODULES.md**.
