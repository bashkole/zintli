# Architecture Assessment: Dual Framework Analysis

## Executive Summary

You currently have **THREE backend frameworks** running simultaneously:
1. **Django** (Python) - Legacy backend in `/archive/zintli/` - NOT RUNNING
2. **Express API** (Node.js/TypeScript) - New backend in `/api/` - RUNNING on port 3000
3. **FastAPI** (Python) - Referenced but NOT IMPLEMENTED

This is causing confusion, routing conflicts, and maintenance overhead.

---

## 1. What is the Express API?

### Current State
- **Location**: `/api/` directory
- **Port**: 3000 (also incorrectly mapped to 18080 in Docker)
- **Language**: TypeScript/Node.js
- **Framework**: Express.js
- **Status**: ✅ RUNNING

### What It's Supposed to Do
According to the architecture documents:
- Handle **new `/api/*` endpoints** (modern API)
- Provide professional F&B features (organizations, sites, suppliers, costing, pricing)
- Serve as the **future replacement** for Django

### What It's Actually Doing
Looking at `api/src/index.ts`, Express is handling:
- ✅ `/api/*` - New professional endpoints (as intended)
- ⚠️ `/api/auth`, `/api/users`, `/api/organizations`, `/api/sites` - **DUPLICATE Django routes**
- ⚠️ `/api/food`, `/api/unit`, `/api/shopping-list` - **TEMPORARY stubs** (marked with TODO comments)
- ⚠️ `/api/supplier`, `/api/supermarket` - **Aliases for Django compatibility**

**Problem**: Express is acting as both the new API AND a compatibility layer for Django endpoints that don't exist.

---

## 2. Why Do We Have This Dual Framework?

### Original Plan (According to Architecture Docs)

**Phase 1: Greenfield Project**
- Initial architecture document (2025-01-27) specified: **Node.js/Express.js for backend**
- Rationale: "JavaScript/TypeScript ecosystem consistency across mobile, web, and backend"
- Django was explicitly **rejected** in research: "Python/Django: Rejected due to mobile/web language inconsistency"

**Phase 2: Brownfield Discovery**
- Found existing **Zintli Django application** in `/archive/zintli/`
- Migration plan created to "build upon existing Zintli codebase"
- Strategy: Keep Django running for legacy endpoints, build new features in Express

**Phase 3: Current Mess**
- Django backend is **NOT RUNNING** (should be on port 18080)
- Express API is handling **both new AND legacy endpoints**
- Port 18080 is incorrectly mapped to Express (should be Django)
- Mobile app expects Django endpoints but gets Express responses

### The Root Cause

**Architectural Decision Flip-Flop:**
1. Started as greenfield → Chose Express.js
2. Discovered Django codebase → Decided to keep both
3. Never properly set up Django → Express became a compatibility layer
4. Express now has duplicate routes marked "TEMPORARY" that never got removed

---

## 3. Why Not Move to FastAPI?

### FastAPI References in Codebase

FastAPI is mentioned **153 times** in the codebase, but:
- ❌ **NO FastAPI implementation exists**
- ❌ **NO FastAPI service running**
- ⚠️ Mobile app has `FASTAPI_BASE_URL` config pointing to port 8000 (nothing there)
- ⚠️ Many TODO comments say "needs FastAPI endpoint"

### Why FastAPI Was Considered

From `brief.md`:
- FastAPI offers better performance for CPU-intensive tasks
- Superior automatic API documentation
- Excellent type safety

### Why Express Was Chosen Instead

From `specs/001-foundation-core-infra/research.md`:
1. **Full-Stack JavaScript Consistency** - React Native + React.js + Express.js = one language
2. **Rich Ecosystem** - Node.js has extensive food service integration libraries
3. **Rapid MVP Development** - Express.js is lightweight and flexible
4. **Real-time Features** - Node.js excels at WebSockets/SSE
5. **Team Efficiency** - Single language reduces learning curve

**Decision**: Express.js was chosen over FastAPI for JavaScript consistency.

### The Contradiction

- Architecture says: "Express.js chosen over FastAPI"
- Codebase says: "Needs FastAPI endpoint" (153 references)
- Reality: **Neither Django nor FastAPI is running**

**Conclusion**: FastAPI was never implemented, but the codebase still references it, creating confusion.

---

## 4. What Happened to Django?

### Django's Intended Role

According to `archive/reports/ARCHITECTURE-NOTES.md`:
- **Location**: `/archive/zintli/` directory
- **Port**: 18080
- **Purpose**: Handle all Django-style endpoints:
  - `/api/food/` - Ingredients
  - `/api/unit/` - Units
  - `/api/supermarket/` - Suppliers
  - `/api/shopping-list/` - Shopping lists
  - `/api/auth/` - Authentication
  - `/api/recipe/` - Recipes
  - `/api/space/` - Organizations
  - `/api/site/` - Sites
  - `/api/user/` - Users
  - `/api/supplier-account/` - Supplier accounts
  - **`/admin/`** - Django admin interface

### Django's Current State

- ❌ **NOT RUNNING** - No Django container active
- ❌ **Port 18080 is mapped to Express** (incorrectly)
- ❌ **Docker compose file exists** in `/archive/docker-compose.yml` but not started
- ⚠️ **Express has temporary stubs** for Django endpoints

### Why Django Was Meant to Help Faster Development

Django provides:
- **Admin interface** - Built-in admin panel (what you're trying to access)
- **ORM** - Database models and migrations
- **Authentication** - Django allauth with OAuth2
- **Existing codebase** - Zintli recipe management system
- **Rapid prototyping** - Django's "batteries included" philosophy

### What Actually Happened

1. **Django codebase discovered** in `/archive/zintli/`
2. **Migration plan created** to keep Django for legacy endpoints
3. **Django never started** - Docker compose not run
4. **Express became compatibility layer** - Added duplicate routes
5. **Port confusion** - 18080 mapped to Express instead of Django
6. **Admin interface inaccessible** - Because Django isn't running

---

## Current Architecture Reality

```
┌─────────────────────────────────────────────────────────┐
│                    NGINX (Port 443)                       │
│  /admin/ → Should proxy to Django:18080 (NOT WORKING)    │
│  /api/ → Should proxy to Django:18080 (NOT WORKING)       │
│  /api/ → Proxies to Express:3000 (WORKING)            │
└─────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │                                   │
┌───────▼────────┐                  ┌──────▼────────┐
│  Express API   │                  │  Django       │
│  Port 3000     │                  │  Port 18080   │
│  ✅ RUNNING    │                  │  ❌ NOT RUNNING│
│                │                  │                │
│  Handles:      │                  │  Should Handle:│
│  - /api/*   │                  │  - /api/*      │
│  - /api/auth   │                  │  - /admin/     │
│  - /api/food   │                  │                │
│  - /api/unit   │                  │                │
│  (TEMPORARY)   │                  │                │
└────────────────┘                  └────────────────┘
```

**Problem**: Express is doing Django's job because Django isn't running.

---

## Recommendations

### Option 1: Full Express Migration (Recommended)

**Pros:**
- ✅ Single framework (simpler architecture)
- ✅ TypeScript consistency across stack
- ✅ Already running and partially implemented
- ✅ Matches original greenfield architecture decision

**Cons:**
- ❌ Need to migrate Django admin functionality
- ❌ Need to reimplement Django endpoints in Express
- ❌ Lose Django's built-in admin interface

**Action Items:**
1. Remove all "TEMPORARY" Django compatibility routes from Express
2. Implement missing endpoints properly in Express
3. Create admin interface in React.js web app
4. Archive Django codebase (keep for reference)

### Option 2: Keep Django + Express (Current Plan)

**Pros:**
- ✅ Django admin interface available
- ✅ Leverage existing Django codebase
- ✅ Clear separation: Django = legacy, Express = new

**Cons:**
- ❌ Dual framework maintenance overhead
- ❌ Routing complexity (nginx, port management)
- ❌ TypeScript + Python = two languages
- ❌ Currently broken (Django not running)

**Action Items:**
1. **IMMEDIATELY**: Start Django backend on port 18080
2. Remove Express routes that duplicate Django endpoints
3. Fix nginx routing to properly proxy to Django
4. Update Docker compose to run both services
5. Document which endpoints go to which service

### Option 3: FastAPI Migration (Not Recommended)

**Pros:**
- ✅ Better performance
- ✅ Automatic API docs
- ✅ Python ecosystem

**Cons:**
- ❌ **Third framework** (adds more complexity)
- ❌ Contradicts architecture decision
- ❌ Requires rewriting Express code
- ❌ Still need to solve Django question

**Verdict**: Don't add a third framework. Choose Option 1 or 2.

---

## Immediate Fix Required

### To Access Django Admin (Your Current Goal)

1. **Start Django backend:**
   ```bash
   cd archive
   docker-compose up -d backend
   ```

2. **Fix port mapping:**
   - Remove port 18080 from Express container
   - Ensure Django runs on port 18080

3. **Verify nginx routing:**
   - `/admin/` → Django:18080
   - `/api/*` (except `/api/*`) → Django:18080
   - `/api/*` → Express:3000

4. **Test:**
   ```bash
   curl http://127.0.0.1:18080/admin/
   ```

---

## Conclusion

**The dual framework exists because:**
1. Original plan was Express-only (greenfield)
2. Django codebase discovered (brownfield)
3. Migration plan created but never executed
4. Express became compatibility layer
5. Django never started

**Django's purpose was:**
- Faster development with existing codebase
- Built-in admin interface
- Legacy endpoint compatibility

**What happened:**
- Django was never started
- Express took over Django's responsibilities
- Architecture became confused and contradictory

**Next Steps:**
Choose ONE path forward (Option 1 or 2) and execute it completely. The current hybrid state is causing all the problems you're experiencing.

