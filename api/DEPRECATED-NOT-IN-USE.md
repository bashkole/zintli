# Express API - DEPRECATED

**Status**: NOT IN USE  
**Date**: December 5, 2025

## Notice

This Express.js API (`/api/` folder) was created during initial development but is **NOT the active backend**.

## Actual Backend

**Django Backend** is the correct and active backend:
- **Location**: `.archive/zintli/` (being moved out of archive)
- **Port**: 18080
- **Technology**: Python + Django + Django ORM
- **Database**: PostgreSQL with `cookbook_*` tables

## Why This Exists

This Express API was built as an exploration but the project uses Django as specified in the architecture documents and `DJANGO-MIGRATION-PLAN.md`.

## What to Use Instead

**For mobile app development:**
- Use Django endpoints: `/api/*` (NOT `/api/*`)
- Example: `/api/space/` for organizations
- Example: `/api/user/` for users  
- Example: `/api/site/` for locations

**For API documentation:**
- See Django REST Framework docs at `http://localhost:18080/api/`
- Admin panel at `http://localhost:18080/admin/`

## Do Not Use

- ❌ Prisma schema (`prisma/schema.prisma`)
- ❌ Express controllers (`src/api/controllers/*`)
- ❌ `/api/*` endpoints

All development should target the Django backend.

