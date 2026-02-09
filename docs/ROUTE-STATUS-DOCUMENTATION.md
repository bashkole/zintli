# Route Status Documentation

**Date**: 2025-01-27  
**Status**: ✅ Complete

---

## Overview

This document clarifies the status of all API routes, including those previously marked as "TEMPORARY" or "TODO".

---

## Route Status Categories

### ✅ **ACTIVE - Production Routes**
Routes that are actively used and required for the application to function.

### 🔄 **LEGACY - Compatibility Routes**
Routes maintained for backward compatibility with mobile app or legacy systems.

### 🚧 **DEPRECATED - Migration in Progress**
Routes that are being phased out but still functional during migration.

---

## Route Status by Endpoint

### Authentication Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/auth/login` | ✅ ACTIVE | Primary authentication endpoint |
| `/api/auth/register` | ✅ ACTIVE | User registration |
| `/api/auth/refresh` | ✅ ACTIVE | Token refresh |
| `/api/auth/logout` | ✅ ACTIVE | Session termination |

### User Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/users` | ✅ ACTIVE | Plural form (preferred) |
| `/api/user` | 🔄 LEGACY | Singular form (Django compatibility) |

### Organization Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/organizations` | ✅ ACTIVE | Plural form (preferred) |
| `/api/organization` | 🔄 LEGACY | Singular form (Django compatibility) |
| `/api/space` | 🔄 LEGACY | Django-style alias for organizations |

### Location Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/locations` | ✅ ACTIVE | Plural form (preferred) |
| `/api/site` | 🔄 LEGACY | Django-style alias for locations |

### Recipe Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/recipes` | ✅ ACTIVE | Plural form (preferred) |
| `/api/recipe` | 🔄 LEGACY | Singular form (Django compatibility) |

### Supplier Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/suppliers` | ✅ ACTIVE | Plural form (preferred) |
| `/api/supplier` | 🔄 LEGACY | Singular form (Django compatibility) |
| `/api/supermarket` | 🔄 LEGACY | Django-style alias for suppliers |
| `/api/supplier-account` | ✅ ACTIVE | Supplier account management |

### Food/Ingredient Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/food` | 🔄 LEGACY | **ACTIVE** - Served by Express (JWT auth); may proxy to Django when configured |
| | | Used by mobile app (`API_ENDPOINTS.DJANGO.FOOD`) |
| | | Will remain until full migration to Express API |

**Details**:
- **Purpose**: Ingredient management. Express validates JWT and serves from Prisma or proxies to Django when `LEGACY_API_BASE_URL` is set.
- **Mobile App Usage**: Actively used (`/api/food/` endpoints in `mobile/src/config/api.ts`). Mobile sends Bearer JWT from Express login.
- **Implementation**: `api/src/api/routes/food.ts` - Uses `authenticateToken` (JWT); GET list uses Prisma only; create/update may proxy to Django.
- **Status**: Required for mobile app compatibility.
- **Deployment**: Reverse proxy must route `/api/food` to **Express** (port 3000), not Django. If `/api/food` is sent to Django, Django will return 401 "Authentication credentials were not provided" because it does not accept the app's Bearer JWT.
- **Migration Plan**: Will be replaced with `/api/products` or `/api/ingredients` when migration is complete.

### Unit Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/unit` | 🔄 LEGACY | **ACTIVE** - In-memory unit management |
| | | Used by mobile app (`API_ENDPOINTS.DJANGO.UNITS`) |
| | | Temporary until unit repository is implemented |

**Details**:
- **Purpose**: Unit of measurement management (kg, g, l, ml, etc.)
- **Mobile App Usage**: Actively used (`/api/unit/` endpoints in `mobile/src/config/api.ts`)
- **Implementation**: `api/src/api/routes/units.ts` - In-memory store (not using database yet)
- **Status**: Required for mobile app compatibility
- **Migration Plan**: Will be migrated to use database repository when unit repository is implemented

### Shopping List Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/shopping-list` | ✅ ACTIVE | Shopping list management |
| `/api/shopping-list-recipe` | 🔄 LEGACY | Django-style alias |
| `/api/shopping-list-entry` | 🔄 LEGACY | Django-style alias |

### Other Routes
| Route | Status | Notes |
|-------|--------|-------|
| `/api/costing` | ✅ ACTIVE | Cost calculation |
| `/api/pricing` | ✅ ACTIVE | Price management |
| `/api/uploads` | ✅ ACTIVE | File upload handling |
| `/api/profitability` | ✅ ACTIVE | Profitability analysis |
| `/api/reconciliation` | ✅ ACTIVE | Stock reconciliation |
| `/api/reports` | ✅ ACTIVE | Report generation |
| `/api/roles` | ✅ ACTIVE | Role management |

---

## Mobile App Route Usage

The mobile app (`mobile/src/config/api.ts`) uses the following routes:

### Django Backend Routes (Legacy)
```typescript
API_ENDPOINTS.DJANGO.FOOD = {
  LIST: '/api/food/',
  DETAIL: (id) => `/api/food/${id}/`,
  CREATE: '/api/food/',
  UPDATE: (id) => `/api/food/${id}/`,
  DELETE: (id) => `/api/food/${id}/`,
  SEARCH: '/api/food/search/',
}

API_ENDPOINTS.DJANGO.UNITS = {
  LIST: '/api/unit/',
  DETAIL: (id) => `/api/unit/${id}/`,
  CREATE: '/api/unit/',
  UPDATE: (id) => `/api/unit/${id}/`,
  DELETE: (id) => `/api/unit/${id}/`,
}
```

**Conclusion**: `/api/food` and `/api/unit` are **actively used** by the mobile app and must remain active.

---

## Migration Strategy

### Phase 1: Current Status ✅
- Express API handles authentication, users, organizations, locations, recipes, suppliers
- `/api/food` is served by Express (JWT); reverse proxy must route it to Express. Express may proxy to Django when `LEGACY_API_BASE_URL` is set. `/api/unit` is in-memory in Express.
- Mobile app uses Express for auth and food/recipe/etc.; all requests must hit Express so Bearer JWT works.

### Phase 2: In Progress 🚧
- Migrating food/ingredient management to Express API
- Implementing unit repository for database storage
- Updating mobile app to use new Express endpoints

### Phase 3: Future 📋
- Remove Django backend dependencies
- Consolidate all routes to Express API
- Remove legacy route aliases

---

## Action Items

### ✅ Completed
- [x] Documented route status
- [x] Identified mobile app dependencies
- [x] Updated route comments in code
- [x] Refactored organizationController to use LocationService

### 🔄 In Progress
- [ ] Implement unit repository for database storage
- [ ] Migrate food/ingredient management to Express API
- [ ] Update mobile app to use new endpoints

### 📋 Future
- [ ] Remove Django backend dependencies
- [ ] Remove legacy route aliases
- [ ] Consolidate to single API surface

---

## Notes

1. **"Temporary" routes are actually required**: Routes marked as "TEMPORARY" in comments are actively used by the mobile app and cannot be removed yet.

2. **Migration is gradual**: The migration from Django to Express is happening gradually, with both systems running in parallel.

3. **Backward compatibility**: Legacy route aliases are maintained to ensure mobile app compatibility during migration.

4. **Documentation**: All route statuses are now clearly documented to avoid confusion.

---

## Conclusion

**Status**: ✅ **All routes documented and status clarified**

- `/api/food` and `/api/unit` are **ACTIVE** and **REQUIRED** for mobile app
- Legacy route aliases are maintained for backward compatibility
- Migration strategy is in place for gradual transition

**No routes should be removed without updating the mobile app first.**
