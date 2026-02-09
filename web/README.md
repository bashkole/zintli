# Zintli Admin Web

React (Vite + TypeScript) admin UI with Tailwind and shadcn-style components. Uses the FastAPI backend at `/api/v1`.

## Setup

```bash
cd web
npm install
```

## Run (development)

With the FastAPI backend running on port 8000:

```bash
npm run dev
```

- App: http://localhost:3001 (or next available port if in use)
- API requests to `/api/*` are proxied to http://localhost:8018 (see `vite.config.ts`).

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

Nav links for Suppliers, Orders, Reports, Settings, and Admin are present but those sections are not yet implemented (see refactor plan).

## Stack

- Vite, React 18, TypeScript
- React Router
- Tailwind CSS, shadcn-style UI (`components/ui/`: Button, Input, Card, Table, Label)
- API client and auth context in `src/api/client.ts` and `src/contexts/AuthContext.tsx`

API reference: **docs/API-FASTAPI-MODULES.md**.
