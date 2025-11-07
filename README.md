# Zintli Platform Reset

This repository has been cleaned and reorganized to provide a lean starting point for the current development phase. Legacy automation bundles, unused tooling, and archived vendor projects were moved under `archive/` or removed entirely so that only the active API, mobile client, documentation, and specifications remain at the root.

## Repository Layout

```
api/        Node.js backend (Express + Prisma)
archive/    Historical documentation, backups, and legacy scaffolding
config/     Example environment files and shared configuration snippets
docs/       Active architecture notes and story summaries
mobile/     Expo React Native application
scripts/    Maintenance utilities (database checks, etc.)
specs/      Product specifications and API contracts
```

## Prerequisites

- Node.js 18+
- npm 9+
- Docker (optional, for local PostgreSQL and Redis)

## Getting Started

Install root and workspace dependencies:

```bash
cd /var/www/vhosts/zintli.app/httpdocs
npm install
npm run setup:api
npm run setup:mobile
```

Spin up infrastructure and start the API:

```bash
docker-compose up -d postgres redis
cd api
cp .env.example .env            # adjust connection strings
npm run db:migrate
npm run db:seed                 # optional demo data
npm run dev
```

Run the Expo client:

```bash
cd mobile
npm install                     # first run only
npm run start
```

## Environment Configuration

Sample configuration files live under `config/examples/`:

- `.env.root.example` – root-level environment variables
- `.env.smtp.example` – SMTP credentials template for the API

Copy any template to the appropriate location and update secrets before running the services.

## Documentation

- `docs/architecture/` – current technical blueprints
- `docs/stories/` – development narratives for the active epics
- `specs/` – feature contracts (OpenAPI, data models, and plans)
- `archive/` – legacy notes and scripts retained for reference only

## Scripts

Reusable maintenance utilities are gathered under `scripts/`:

- `maintenance/check-db-data.sh` – quick sanity check for database contents
- `maintenance/check-db-queries.sql` – reference SQL used by the script above

Add additional operational helpers alongside these as needed.

## House Rules

- `node_modules` directories and build artefacts are ignored globally via `.gitignore`
- Automated tests and mock data were intentionally removed to keep the codebase minimal; reintroduce them only if you plan to maintain them
- Any historical document you still need is available under `archive/`

## Next Steps

1. Wire up fresh environment variables using the templates in `config/examples/`
2. Verify the API boots locally (`npm run dev` inside `api/`)
3. Launch the Expo client to ensure the mobile application builds cleanly
4. Commit ongoing work in small, focused batches now that the baseline has been reset

For questions about the archived material or future restructuring, reach out to the project maintainers.