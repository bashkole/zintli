# Architecture Audit and Consistency Plan

**Date**: 2025-01-27  
**Status**: Audit Complete - Action Plan Created  
**Purpose**: Ensure endpoint and database connection consistency across the project

---

## Executive Summary

After reviewing the codebase, documentation, and project navigation, **critical inconsistencies** have been identified in:

1. **Endpoint Routing**: Duplicate mounts, mixed naming conventions, legacy aliases
2. **Database Access**: 7 controllers and 10 services still using Prisma directly
3. **Architecture Compliance**: Only User entity follows the new layered architecture

---

## 1. Endpoint Routing Issues

### 1.1 Duplicate Route Mounts

**Location**: `api/src/index.ts`

**Issues Found**:
```typescript
// DUPLICATE MOUNTS
app.use('/api/auth', authRoutes);        // Line 91
app.use('/api/auth', authRoutes);        // Line 93 - DUPLICATE

app.use('/api/users', userRoutes);       // Line 94
app.use('/api/users', userRoutes);       // Line 95 - DUPLICATE

app.use('/api/roles', roleRoutes);       // Line 97
app.use('/api/roles', roleRoutes);       // Line 98 - DUPLICATE

app.use('/api/organizations', organizationRoutes);  // Line 99
app.use('/api/organizations', organizationRoutes);  // Line 100 - DUPLICATE

app.use('/api/locations', locationRoutes); // Line 103
app.use('/api/locations', locationRoutes); // Line 104 - DUPLICATE
```

**Impact**: 
- Redundant route registration
- Potential middleware execution issues
- Code confusion

**Priority**: HIGH

---

### 1.2 Inconsistent Naming Conventions

**Issues Found**:

| Entity | Plural Endpoint | Singular Endpoint | Legacy Alias |
|--------|----------------|-------------------|--------------|
| Users | `/api/users` ✅ | `/api/user` ⚠️ | None |
| Organizations | `/api/organizations` ✅ | `/api/organization` ⚠️ | `/api/space` ⚠️ |
| Locations | `/api/locations` ✅ | None | `/api/site` ⚠️ |
| Recipes | `/api/recipes` ✅ | `/api/recipe` ⚠️ | None |
| Suppliers | `/api/suppliers` ✅ | `/api/supplier` ⚠️ | `/api/supermarket` ⚠️ |
| Roles | `/api/roles` ✅ | None | None |

**Impact**:
- Confusion for API consumers
- Inconsistent developer experience
- Maintenance overhead

**Priority**: MEDIUM

---

### 1.3 Temporary/Legacy Routes

**Issues Found**:
```typescript
// TEMPORARY routes marked with TODO comments
app.use('/api/food', foodRoutes);           // Line 127 - TEMPORARY
app.use('/api/unit', unitRoutes);           // Line 128 - TEMPORARY
app.use('/api/supplier', supplierRoutes);   // Line 111 - TEMPORARY
app.use('/api/supermarket', supplierRoutes); // Line 112 - TEMPORARY
```

**Comments Found**:
- "TEMPORARY: Re-enabled Django-style routes until Django backend is running"
- "TODO: Once Django backend is running, remove these routes"

**Impact**:
- Technical debt accumulation
- Unclear which routes are permanent vs temporary
- Potential breaking changes when removed

**Priority**: MEDIUM

---

## 2. Database Connection Issues

### 2.1 Controllers Using Prisma Directly

**Controllers Still Violating Architecture**:

| Controller | File | Prisma Usage | Status |
|------------|------|--------------|--------|
| organizationController | `api/src/api/controllers/organizationController.ts` | ✅ Direct | ❌ Needs Refactor |
| locationController | `api/src/api/controllers/locationController.ts` | ✅ Direct | ❌ Needs Refactor |
| authController | `api/src/api/controllers/authController.ts` | ✅ Direct | ❌ Needs Refactor |
| supplierController | `api/src/api/controllers/supplierController.ts` | ✅ Direct | ❌ Needs Refactor |
| reportsController | `api/src/api/controllers/reportsController.ts` | ✅ Direct | ❌ Needs Refactor |
| roleController | `api/src/api/controllers/roleController.ts` | ✅ Direct | ❌ Needs Refactor |
| recipeController | `api/src/api/controllers/recipeController.ts` | ✅ Direct | ❌ Needs Refactor |
| **userController** | `api/src/api/controllers/userController.ts` | ❌ None | ✅ **COMPLIANT** |

**Total**: 7 controllers need refactoring (1 already compliant)

**Priority**: HIGH

---

### 2.2 Services Using Prisma Directly

**Services Still Violating Architecture**:

| Service | File | Prisma Usage | Status |
|---------|------|--------------|--------|
| userService | `api/src/services/userService.ts` | ⚠️ Partial* | ⚠️ Needs Cleanup |
| supplierService | `api/src/services/supplierService.ts` | ✅ Direct | ❌ Needs Refactor |
| reportingService | `api/src/services/reportingService.ts` | ✅ Direct | ❌ Needs Refactor |
| rbacService | `api/src/services/rbacService.ts` | ✅ Direct | ❌ Needs Refactor |
| priceService | `api/src/services/priceService.ts` | ✅ Direct | ❌ Needs Refactor |
| reconciliationService | `api/src/services/reconciliationService.ts` | ✅ Direct | ❌ Needs Refactor |
| uploadService | `api/src/services/uploadService.ts` | ✅ Direct | ❌ Needs Refactor |
| profitabilityService | `api/src/services/profitabilityService.ts` | ✅ Direct | ❌ Needs Refactor |
| costingService | `api/src/services/costingService.ts` | ✅ Direct | ❌ Needs Refactor |
| auditService | `api/src/services/auditService.ts` | ✅ Direct | ⚠️ Special Case** |

*userService uses Prisma for Session, Location, Role operations (should use repositories)  
**auditService may be acceptable as infrastructure service

**Total**: 10 services need review/refactoring

**Priority**: HIGH

---

### 2.3 Missing Repositories

**Repositories Needed** (based on Prisma schema):

| Entity | Repository Status | Priority |
|--------|------------------|----------|
| User | ✅ **EXISTS** | - |
| Organization | ❌ Missing | HIGH |
| Location | ❌ Missing | HIGH |
| Role | ❌ Missing | HIGH |
| Recipe | ❌ Missing | MEDIUM |
| Supplier | ❌ Missing | MEDIUM |
| Session | ❌ Missing | MEDIUM |
| UserLocationAssignment | ❌ Missing | MEDIUM |
| Product | ❌ Missing | LOW |
| Order | ❌ Missing | LOW |
| Delivery | ❌ Missing | LOW |
| Invoice | ❌ Missing | LOW |
| RecipeCost | ❌ Missing | LOW |
| PriceChange | ❌ Missing | LOW |
| SalesUpload | ❌ Missing | LOW |
| StockUpload | ❌ Missing | LOW |
| CostReport | ❌ Missing | LOW |
| PriceAlert | ❌ Missing | LOW |

**Total**: 1 repository exists, 17+ repositories needed

**Priority**: HIGH (for core entities)

---

## 3. Architecture Compliance Issues

### 3.1 Layer Violations

**Current State**:
- ✅ Routes → Controllers (mostly compliant)
- ⚠️ Controllers → Services (7 controllers bypass services)
- ❌ Services → Repositories (10 services bypass repositories)
- ❌ Repositories → Prisma (only 1 repository exists)

**Target State**:
- ✅ Routes → Controllers
- ✅ Controllers → Services
- ✅ Services → Repositories
- ✅ Repositories → Prisma

**Gap**: Significant architectural violations across multiple layers

**Priority**: HIGH

---

## 4. Action Plan

### Phase 1: Endpoint Cleanup (Quick Wins)

**Goal**: Remove duplicates and standardize endpoint naming

**Tasks**:
1. **TASK-001**: Remove duplicate route mounts in `api/src/index.ts`
   - Remove duplicate `/api/auth` mount (line 93)
   - Remove duplicate `/api/users` mount (line 95)
   - Remove duplicate `/api/roles` mount (line 98)
   - Remove duplicate `/api/organizations` mount (line 100)
   - Remove duplicate `/api/locations` mount (line 104)
   - **Estimated Time**: 15 minutes
   - **Priority**: HIGH

2. **TASK-002**: Document endpoint naming convention
   - Create `docs/API-ENDPOINT-CONVENTIONS.md`
   - Define standard: Use plural for collections (`/api/users`)
   - Document legacy aliases and deprecation timeline
   - **Estimated Time**: 30 minutes
   - **Priority**: MEDIUM

3. **TASK-003**: Resolve temporary route status
   - Audit `/api/food`, `/api/unit`, `/api/supplier`, `/api/supermarket`
   - Decide: Keep permanently or remove
   - Update documentation
   - Remove TODO comments if keeping
   - **Estimated Time**: 1 hour
   - **Priority**: MEDIUM

---

### Phase 2: Core Repository Implementation

**Goal**: Create repositories for critical entities

**Tasks**:
4. **TASK-004**: Create OrganizationRepository
   - File: `api/src/repositories/organizationRepository.ts`
   - Implement all CRUD operations
   - Add helper methods (findByName, findByCreator, etc.)
   - Export from `api/src/repositories/index.ts`
   - **Estimated Time**: 2 hours
   - **Priority**: HIGH

5. **TASK-005**: Create LocationRepository
   - File: `api/src/repositories/locationRepository.ts`
   - Implement all CRUD operations
   - Add helper methods (findByOrganization, findActive, etc.)
   - Export from `api/src/repositories/index.ts`
   - **Estimated Time**: 2 hours
   - **Priority**: HIGH

6. **TASK-006**: Create RoleRepository
   - File: `api/src/repositories/roleRepository.ts`
   - Implement all CRUD operations
   - Add helper methods (findByName, findByOrganization, findSystemRoles, etc.)
   - Export from `api/src/repositories/index.ts`
   - **Estimated Time**: 1.5 hours
   - **Priority**: HIGH

7. **TASK-007**: Create SessionRepository
   - File: `api/src/repositories/sessionRepository.ts`
   - Implement CRUD operations
   - Add helper methods (findActiveByUser, findExpired, etc.)
   - Export from `api/src/repositories/index.ts`
   - **Estimated Time**: 1 hour
   - **Priority**: MEDIUM

8. **TASK-008**: Create RecipeRepository
   - File: `api/src/repositories/recipeRepository.ts`
   - Implement all CRUD operations
   - Add helper methods (findByOrganization, findByLocation, search, etc.)
   - Export from `api/src/repositories/index.ts`
   - **Estimated Time**: 2 hours
   - **Priority**: MEDIUM

---

### Phase 3: Service Layer Refactoring

**Goal**: Refactor services to use repositories

**Tasks**:
9. **TASK-009**: Refactor OrganizationService
   - Update to use OrganizationRepository
   - Remove direct Prisma calls
   - Move business logic from controller
   - **Estimated Time**: 2 hours
   - **Priority**: HIGH

10. **TASK-010**: Refactor LocationService
    - Update to use LocationRepository
    - Remove direct Prisma calls
    - Move business logic from controller
    - **Estimated Time**: 2 hours
    - **Priority**: HIGH

11. **TASK-011**: Refactor RoleService
    - Update to use RoleRepository
    - Remove direct Prisma calls
    - Move business logic from controller
    - **Estimated Time**: 1.5 hours
    - **Priority**: HIGH

12. **TASK-012**: Refactor AuthService
    - Update to use UserRepository and SessionRepository
    - Remove direct Prisma calls
    - Move business logic from controller
    - **Estimated Time**: 2 hours
    - **Priority**: HIGH

13. **TASK-013**: Refactor RecipeService
    - Update to use RecipeRepository
    - Remove direct Prisma calls
    - Move business logic from controller
    - **Estimated Time**: 2 hours
    - **Priority**: MEDIUM

14. **TASK-014**: Cleanup UserService
    - Replace Session Prisma calls with SessionRepository
    - Replace Location Prisma calls with LocationRepository
    - Replace Role Prisma calls with RoleRepository
    - **Estimated Time**: 1 hour
    - **Priority**: MEDIUM

---

### Phase 4: Controller Layer Refactoring

**Goal**: Refactor controllers to use services only

**Tasks**:
15. **TASK-015**: Refactor OrganizationController
    - Remove Prisma imports
    - Use OrganizationService
    - Simplify to HTTP-only concerns
    - **Estimated Time**: 1 hour
    - **Priority**: HIGH

16. **TASK-016**: Refactor LocationController
    - Remove Prisma imports
    - Use LocationService
    - Simplify to HTTP-only concerns
    - **Estimated Time**: 1 hour
    - **Priority**: HIGH

17. **TASK-017**: Refactor RoleController
    - Remove Prisma imports
    - Use RoleService
    - Simplify to HTTP-only concerns
    - **Estimated Time**: 1 hour
    - **Priority**: HIGH

18. **TASK-018**: Refactor AuthController
    - Remove Prisma imports
    - Use AuthService
    - Simplify to HTTP-only concerns
    - **Estimated Time**: 1.5 hours
    - **Priority**: HIGH

19. **TASK-019**: Refactor RecipeController
    - Remove Prisma imports
    - Use RecipeService
    - Simplify to HTTP-only concerns
    - **Estimated Time**: 1 hour
    - **Priority**: MEDIUM

20. **TASK-020**: Refactor SupplierController
    - Create SupplierRepository first
    - Create SupplierService
    - Refactor controller to use service
    - **Estimated Time**: 3 hours
    - **Priority**: MEDIUM

21. **TASK-021**: Refactor ReportsController
    - Review if reports need repository pattern
    - May use existing repositories for data aggregation
    - Refactor to use services
    - **Estimated Time**: 2 hours
    - **Priority**: LOW

---

### Phase 5: Documentation and Validation

**Goal**: Document architecture and validate compliance

**Tasks**:
22. **TASK-022**: Create endpoint inventory document
    - List all active endpoints
    - Document naming conventions
    - Mark deprecated endpoints
    - **Estimated Time**: 2 hours
    - **Priority**: MEDIUM

23. **TASK-023**: Create architecture compliance checklist
    - Document rules for each layer
    - Create automated checks (if possible)
    - **Estimated Time**: 1 hour
    - **Priority**: MEDIUM

24. **TASK-024**: Update API documentation
    - Update Swagger/OpenAPI docs
    - Ensure all endpoints documented
    - **Estimated Time**: 2 hours
    - **Priority**: LOW

25. **TASK-025**: Create migration guide
    - Document how to migrate remaining entities
    - Provide examples and patterns
    - **Estimated Time**: 1 hour
    - **Priority**: LOW

---

## 5. Task Summary

### By Priority

**HIGH Priority** (Must Fix):
- TASK-001: Remove duplicate route mounts
- TASK-004: Create OrganizationRepository
- TASK-005: Create LocationRepository
- TASK-006: Create RoleRepository
- TASK-009: Refactor OrganizationService
- TASK-010: Refactor LocationService
- TASK-011: Refactor RoleService
- TASK-012: Refactor AuthService
- TASK-015: Refactor OrganizationController
- TASK-016: Refactor LocationController
- TASK-017: Refactor RoleController
- TASK-018: Refactor AuthController

**MEDIUM Priority** (Should Fix):
- TASK-002: Document endpoint naming convention
- TASK-003: Resolve temporary route status
- TASK-007: Create SessionRepository
- TASK-008: Create RecipeRepository
- TASK-013: Refactor RecipeService
- TASK-014: Cleanup UserService
- TASK-019: Refactor RecipeController
- TASK-020: Refactor SupplierController
- TASK-022: Create endpoint inventory document
- TASK-023: Create architecture compliance checklist

**LOW Priority** (Nice to Have):
- TASK-021: Refactor ReportsController
- TASK-024: Update API documentation
- TASK-025: Create migration guide

---

## 6. Estimated Timeline

### Sprint 1 (Week 1): Quick Wins + Core Repositories
- TASK-001: Remove duplicates (15 min)
- TASK-004: OrganizationRepository (2 hrs)
- TASK-005: LocationRepository (2 hrs)
- TASK-006: RoleRepository (1.5 hrs)
- **Total**: ~6 hours

### Sprint 2 (Week 2): Service Refactoring
- TASK-009: OrganizationService (2 hrs)
- TASK-010: LocationService (2 hrs)
- TASK-011: RoleService (1.5 hrs)
- TASK-012: AuthService (2 hrs)
- **Total**: ~7.5 hours

### Sprint 3 (Week 3): Controller Refactoring
- TASK-015: OrganizationController (1 hr)
- TASK-016: LocationController (1 hr)
- TASK-017: RoleController (1 hr)
- TASK-018: AuthController (1.5 hrs)
- **Total**: ~4.5 hours

### Sprint 4 (Week 4): Remaining Entities
- TASK-007: SessionRepository (1 hr)
- TASK-008: RecipeRepository (2 hrs)
- TASK-013: RecipeService (2 hrs)
- TASK-014: UserService cleanup (1 hr)
- TASK-019: RecipeController (1 hr)
- **Total**: ~7 hours

**Total Estimated Time**: ~25 hours of focused development

---

## 7. Success Criteria

### Endpoint Consistency
- ✅ No duplicate route mounts
- ✅ Consistent naming convention documented
- ✅ All temporary routes resolved

### Database Access Consistency
- ✅ Zero controllers using Prisma directly
- ✅ Zero services using Prisma directly (except infrastructure services)
- ✅ All entities have repositories

### Architecture Compliance
- ✅ All controllers follow: Controller → Service pattern
- ✅ All services follow: Service → Repository pattern
- ✅ All repositories follow: Repository → Prisma pattern

---

## 8. Risk Mitigation

### Risk 1: Breaking Changes
- **Mitigation**: Keep legacy endpoints during transition
- **Mitigation**: Comprehensive testing before removal

### Risk 2: Time Overrun
- **Mitigation**: Prioritize HIGH priority tasks first
- **Mitigation**: Break large tasks into smaller chunks

### Risk 3: Incomplete Migration
- **Mitigation**: Track progress in this document
- **Mitigation**: Regular reviews and checkpoints

---

## 9. Next Steps

1. **Review this plan** with team
2. **Prioritize tasks** based on business needs
3. **Assign tasks** to developers
4. **Start with TASK-001** (quick win)
5. **Track progress** using task list

---

## 10. References

- Stack Redefinition Document: `docs/STACK-REDEFINITION.md`
- Architecture Summary: `docs/STACK-REDEFINITION-SUMMARY.md`
- Database Architecture: `docs/DATABASE-ARCHITECTURE.md`
