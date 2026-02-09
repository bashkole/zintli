# Quick Reference: Consistency Issues

**Last Updated**: 2025-01-27

---

## Critical Issues Summary

### 🔴 HIGH PRIORITY

1. **7 Controllers Using Prisma Directly**
   - organizationController.ts
   - locationController.ts
   - authController.ts
   - supplierController.ts
   - reportsController.ts
   - roleController.ts
   - recipeController.ts

2. **10 Services Using Prisma Directly**
   - userService.ts (partial - needs cleanup)
   - supplierService.ts
   - reportingService.ts
   - rbacService.ts
   - priceService.ts
   - reconciliationService.ts
   - uploadService.ts
   - profitabilityService.ts
   - costingService.ts
   - auditService.ts (may be acceptable)

3. **Missing Core Repositories**
   - OrganizationRepository
   - LocationRepository
   - RoleRepository
   - SessionRepository
   - RecipeRepository

4. **Duplicate Route Mounts**
   - `/api/auth` mounted twice
   - `/api/users` mounted twice
   - `/api/roles` mounted twice
   - `/api/organizations` mounted twice
   - `/api/locations` mounted twice

---

## Endpoint Naming Inconsistencies

| Entity | Plural | Singular | Legacy Alias |
|--------|--------|----------|--------------|
| Users | ✅ `/api/users` | ⚠️ `/api/user` | - |
| Organizations | ✅ `/api/organizations` | ⚠️ `/api/organization` | ⚠️ `/api/space` |
| Locations | ✅ `/api/locations` | - | ⚠️ `/api/site` |
| Recipes | ✅ `/api/recipes` | ⚠️ `/api/recipe` | - |
| Suppliers | ✅ `/api/suppliers` | ⚠️ `/api/supplier` | ⚠️ `/api/supermarket` |

---

## Temporary Routes (Need Decision)

- `/api/food` - Marked TEMPORARY
- `/api/unit` - Marked TEMPORARY
- `/api/supplier` - Marked TEMPORARY
- `/api/supermarket` - Marked TEMPORARY

---

## Architecture Compliance Status

| Layer | Status | Compliance |
|-------|--------|------------|
| Routes → Controllers | ✅ | 100% |
| Controllers → Services | ⚠️ | 12.5% (1/8) |
| Services → Repositories | ❌ | 0% (0/10) |
| Repositories → Prisma | ⚠️ | 5.9% (1/17) |

---

## Quick Fixes (15 minutes)

1. Remove duplicate route mounts (TASK-001)
2. Document endpoint conventions (TASK-002)

---

## Full Plan

See `docs/ARCHITECTURE-AUDIT-AND-PLAN.md` for complete task breakdown and timeline.
