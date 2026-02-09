# Django Full Backend Migration Plan

## Executive Summary

**Goal**: Migrate entire backend from Express.js (Node.js/TypeScript) to Django (Python)  
**Timeline**: Immediate execution  
**Priority**: CRITICAL - Unify backend architecture

---

## Current State Analysis

### Express API Endpoints to Migrate

| Express Route | Django Equivalent | Status | Priority |
|--------------|-------------------|--------|----------|
| `/api/auth/*` | `/api/auth/*` | ✅ Exists | P0 |
| `/api/users/*` | `/api/user/*` | ✅ Exists | P0 |
| `/api/roles/*` | Need to create | ❌ Missing | P1 |
| `/api/organizations/*` | `/api/organization/*` | ✅ Exists | P0 |
| `/api/locations/*` | `/api/site/*` | ✅ Exists | P0 |
| `/api/recipes/*` | `/api/recipe/*` | ✅ Exists | P0 |
| `/api/suppliers/*` | `/api/supermarket/*` | ✅ Exists | P0 |
| `/api/costing/*` | Need to create | ❌ Missing | P1 |
| `/api/pricing/*` | Need to create | ❌ Missing | P1 |
| `/api/uploads/*` | Need to create | ❌ Missing | P1 |
| `/api/profitability/*` | Need to create | ❌ Missing | P2 |
| `/api/reconciliation/*` | Need to create | ❌ Missing | P2 |
| `/api/reports/*` | Need to create | ❌ Missing | P2 |
| `/api/food/*` | `/api/food/*` | ✅ Exists | P0 |
| `/api/unit/*` | `/api/unit/*` | ✅ Exists | P0 |
| `/api/shopping-list/*` | `/api/shopping-list-recipe/*` | ✅ Exists | P0 |
| `/api/supplier-account/*` | `/api/supplier-account/*` | ✅ Exists | P0 |

### Database Migration

**Express uses**: Prisma ORM with PostgreSQL  
**Django uses**: Django ORM with PostgreSQL  
**Action**: Migrate data from Express database to Django database

---

## Phase 1: Infrastructure Setup (Day 1)

### Task 1.1: Start Django Backend
**Priority**: P0 - CRITICAL  
**Estimated Time**: 30 minutes

**Actions**:
1. Navigate to archive directory
2. Check `.env` file exists and is configured
3. Start Django backend:
   ```bash
   cd archive
   docker-compose up -d backend db redis
   ```
4. Verify Django is running on port 18080:
   ```bash
   curl http://127.0.0.1:18080/admin/
   ```
5. Verify database connection

**Acceptance Criteria**:
- [ ] Django backend container running
- [ ] Django accessible on port 18080
- [ ] Admin interface accessible
- [ ] Database migrations applied

### Task 1.2: Fix Nginx Routing
**Priority**: P0 - CRITICAL  
**Estimated Time**: 15 minutes

**Actions**:
1. Verify nginx config has `/admin/` proxy to Django:18080
2. Verify `/api/*` (except `/api/*`) proxies to Django:18080
3. Ensure `/api/*` will proxy to Django:18080 (after migration)
4. Test routing:
   ```bash
   curl https://zintli.app/admin/
   curl https://zintli.app/api/food/
   ```

**Acceptance Criteria**:
- [ ] `/admin/` → Django:18080
- [ ] `/api/*` → Django:18080
- [ ] All routes tested and working

### Task 1.3: Remove Express Port 18080 Mapping
**Priority**: P0 - CRITICAL  
**Estimated Time**: 10 minutes

**Actions**:
1. Stop Express container
2. Verify `docker-compose.yml` doesn't map port 18080 to Express
3. Restart Express on port 3000 only
4. Verify port 18080 is free for Django

**Acceptance Criteria**:
- [ ] Port 18080 not mapped to Express
- [ ] Express only on port 3000
- [ ] Django can bind to port 18080

---

## Phase 2: Core API Migration (Day 1-2)

### Task 2.1: Migrate Authentication Endpoints
**Priority**: P0 - CRITICAL  
**Estimated Time**: 2 hours

**Current Express Routes**:
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `GET /api/auth/profile`

**Django Implementation**:
1. Check existing Django auth endpoints in `archive/zintli/cookbook/views/api.py`
2. Ensure JWT token support (may need to add django-rest-framework-simplejwt)
3. Update endpoints to match Express API contract
4. Test authentication flow

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`
- `archive/zintli/cookbook/urls.py`
- `archive/zintli/recipes/settings.py` (if JWT needed)

**Acceptance Criteria**:
- [ ] All auth endpoints working
- [ ] JWT tokens generated correctly
- [ ] Mobile app can authenticate
- [ ] Token refresh working

### Task 2.2: Migrate User Management
**Priority**: P0 - CRITICAL  
**Estimated Time**: 2 hours

**Current Express Routes**:
- `GET /api/users`
- `POST /api/users`
- `GET /api/users/:id`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`
- `GET /api/users/profile`
- `PUT /api/users/profile`

**Django Implementation**:
1. Check existing Django user endpoints
2. Ensure role management exists (may need to create Role model)
3. Add location assignment endpoints
4. Update to match Express API contract

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`
- `archive/zintli/cookbook/models.py` (if Role model needed)

**Acceptance Criteria**:
- [ ] All user CRUD operations working
- [ ] Role management working
- [ ] Location assignments working
- [ ] Profile management working

### Task 2.3: Migrate Organizations & Sites
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Current Express Routes**:
- Organizations: `GET /api/organizations`, `POST /api/organizations`, etc.
- Locations: `GET /api/locations`, `POST /api/locations`, etc.

**Django Implementation**:
1. Verify Organization model exists (✅ Confirmed in models.py)
2. Verify Site model exists (✅ Confirmed in models.py)
3. Create/update ViewSets for REST API
4. Register URLs

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Organization CRUD working
- [ ] Site CRUD working
- [ ] Site-Organization relationships working

### Task 2.4: Migrate Recipes
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Current Express Routes**:
- `GET /api/recipes`
- `POST /api/recipes`
- `GET /api/recipes/:id`
- `PUT /api/recipes/:id`
- `DELETE /api/recipes/:id`

**Django Implementation**:
1. Verify Recipe model exists (✅ Confirmed)
2. Check existing Recipe ViewSet
3. Update to match Express API contract
4. Ensure versioning support if needed

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`

**Acceptance Criteria**:
- [ ] Recipe CRUD working
- [ ] Recipe search working
- [ ] Recipe versioning (if implemented)

### Task 2.5: Migrate Suppliers
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Current Express Routes**:
- `GET /api/suppliers`
- `POST /api/suppliers`
- `GET /api/suppliers/:id`
- `PUT /api/suppliers/:id`
- `DELETE /api/suppliers/:id`
- `GET /api/suppliers/account`
- `POST /api/suppliers/account`

**Django Implementation**:
1. Verify Supermarket model exists (✅ Confirmed)
2. Verify SupplierAccount model exists (✅ Confirmed)
3. Create/update ViewSets
4. Map Express supplier endpoints to Django supermarket endpoints

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Supplier CRUD working
- [ ] Supplier account management working
- [ ] API contract matches Express

### Task 2.6: Migrate Food/Ingredients
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Current Express Routes**:
- `GET /api/food`
- `POST /api/food`
- `GET /api/food/:id`
- `PUT /api/food/:id`
- `DELETE /api/food/:id`

**Django Implementation**:
1. Verify Food model exists (✅ Confirmed)
2. Check existing Food ViewSet
3. Update to match Express API contract

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`

**Acceptance Criteria**:
- [ ] Food CRUD working
- [ ] Food search working
- [ ] Legacy proxy support removed from Express

### Task 2.7: Migrate Units
**Priority**: P0 - CRITICAL  
**Estimated Time**: 30 minutes

**Current Express Routes**:
- `GET /api/unit`
- `POST /api/unit`
- `GET /api/unit/:id`
- `PUT /api/unit/:id`
- `DELETE /api/unit/:id`

**Django Implementation**:
1. Verify Unit model exists (✅ Confirmed)
2. Check existing Unit ViewSet
3. Update to match Express API contract

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`

**Acceptance Criteria**:
- [ ] Unit CRUD working
- [ ] Legacy proxy support removed from Express

### Task 2.8: Migrate Shopping Lists
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Current Express Routes**:
- `GET /api/shopping-list-recipe`
- `POST /api/shopping-list-recipe`
- `GET /api/shopping-list-entry`
- `POST /api/shopping-list-entry`

**Django Implementation**:
1. Verify ShoppingListRecipe model exists
2. Verify ShoppingListEntry model exists
3. Create/update ViewSets
4. Update to match Express API contract

**Files to Modify**:
- `archive/zintli/cookbook/views/api.py`

**Acceptance Criteria**:
- [ ] Shopping list CRUD working
- [ ] Shopping list entries working
- [ ] Legacy proxy support removed from Express

---

## Phase 3: Professional Features (Day 2-3)

### Task 3.1: Implement Costing Endpoints
**Priority**: P1 - HIGH  
**Estimated Time**: 4 hours

**Current Express Routes**:
- `POST /api/costing/recipe`
- `GET /api/costing/recipe/:id`
- `GET /api/costing/ingredient/:id`
- `GET /api/costing/location/:id`
- `POST /api/costing/batch`

**Django Implementation**:
1. Create CostingService class
2. Create ViewSet for costing endpoints
3. Implement recipe costing logic
4. Implement ingredient costing logic
5. Implement batch costing logic

**Files to Create**:
- `archive/zintli/cookbook/services/costing.py`
- `archive/zintli/cookbook/views/costing.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Recipe costing working
- [ ] Ingredient costing working
- [ ] Batch costing working
- [ ] API contract matches Express

### Task 3.2: Implement Pricing Endpoints
**Priority**: P1 - HIGH  
**Estimated Time**: 3 hours

**Current Express Routes**:
- `PUT /api/pricing/recipe/:id`
- `GET /api/pricing/recipe/:id`
- `GET /api/pricing/menu/:id`
- `GET /api/pricing/location/:id`
- `GET /api/pricing/margins`

**Django Implementation**:
1. Create PricingService class
2. Create ViewSet for pricing endpoints
3. Implement recipe pricing logic
4. Implement menu pricing logic
5. Implement margin calculations

**Files to Create**:
- `archive/zintli/cookbook/services/pricing.py`
- `archive/zintli/cookbook/views/pricing.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Recipe pricing working
- [ ] Menu pricing working
- [ ] Margin calculations working
- [ ] API contract matches Express

### Task 3.3: Implement Upload Endpoints
**Priority**: P1 - HIGH  
**Estimated Time**: 2 hours

**Current Express Routes**:
- `POST /api/uploads/images`
- `POST /api/uploads/documents`
- `GET /api/uploads/:id`
- `GET /api/uploads`
- `DELETE /api/uploads/:id`

**Django Implementation**:
1. Use Django's FileField/ImageField
2. Create ViewSet for upload endpoints
3. Implement file validation
4. Implement file storage (local or S3)

**Files to Create**:
- `archive/zintli/cookbook/views/uploads.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`
- `archive/zintli/recipes/settings.py` (media settings)

**Acceptance Criteria**:
- [ ] Image uploads working
- [ ] Document uploads working
- [ ] File retrieval working
- [ ] File deletion working

### Task 3.4: Implement Profitability Endpoints
**Priority**: P2 - MEDIUM  
**Estimated Time**: 3 hours

**Current Express Routes**:
- `GET /api/profitability/recipe/:id`
- `GET /api/profitability/location/:id`
- `GET /api/profitability/organization/:id`

**Django Implementation**:
1. Create ProfitabilityService class
2. Create ViewSet for profitability endpoints
3. Implement profitability calculations

**Files to Create**:
- `archive/zintli/cookbook/services/profitability.py`
- `archive/zintli/cookbook/views/profitability.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Recipe profitability working
- [ ] Location profitability working
- [ ] Organization profitability working

### Task 3.5: Implement Reconciliation Endpoints
**Priority**: P2 - MEDIUM  
**Estimated Time**: 3 hours

**Current Express Routes**:
- `POST /api/reconciliation/invoices`
- `POST /api/reconciliation/orders`
- `GET /api/reconciliation/discrepancies`
- `GET /api/reconciliation/summary`

**Django Implementation**:
1. Create ReconciliationService class
2. Create ViewSet for reconciliation endpoints
3. Implement invoice reconciliation
4. Implement order reconciliation

**Files to Create**:
- `archive/zintli/cookbook/services/reconciliation.py`
- `archive/zintli/cookbook/views/reconciliation.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] Invoice reconciliation working
- [ ] Order reconciliation working
- [ ] Discrepancy detection working

### Task 3.6: Implement Reports Endpoints
**Priority**: P2 - MEDIUM  
**Estimated Time**: 4 hours

**Current Express Routes**:
- `POST /api/reports/cost-summary`
- `POST /api/reports/expense-analytics`
- `POST /api/reports/supplier-performance`
- `GET /api/reports/inventory`
- `GET /api/reports/sales`
- `GET /api/reports/profit-loss`
- `GET /api/reports/ingredient-usage`

**Django Implementation**:
1. Create ReportsService class
2. Create ViewSet for reports endpoints
3. Implement all report types
4. Add export functionality (CSV, PDF)

**Files to Create**:
- `archive/zintli/cookbook/services/reports.py`
- `archive/zintli/cookbook/views/reports.py`

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] All report types working
- [ ] Report exports working
- [ ] Report filtering working

---

## Phase 4: Database Migration (Day 3)

### Task 4.1: Export Express Database Data
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Actions**:
1. Identify Express database (check `api/src/config/database.ts`)
2. Export all data to JSON/CSV:
   ```bash
   # Export users
   # Export organizations
   # Export locations
   # Export recipes
   # Export suppliers
   # Export food/ingredients
   # Export units
   # Export shopping lists
   ```
3. Verify data integrity

**Acceptance Criteria**:
- [ ] All data exported
- [ ] Data integrity verified
- [ ] Backup created

### Task 4.2: Import Data to Django Database
**Priority**: P0 - CRITICAL  
**Estimated Time**: 2 hours

**Actions**:
1. Create Django management command for data import
2. Import users (map to Django User model)
3. Import organizations (map to Django Organization model)
4. Import locations (map to Django Site model)
5. Import recipes (map to Django Recipe model)
6. Import suppliers (map to Django Supermarket model)
7. Import food/ingredients (map to Django Food model)
8. Import units (map to Django Unit model)
9. Import shopping lists (map to Django ShoppingList models)
10. Verify all data imported correctly

**Files to Create**:
- `archive/zintli/cookbook/management/commands/import_express_data.py`

**Acceptance Criteria**:
- [ ] All data imported
- [ ] Foreign key relationships maintained
- [ ] Data integrity verified
- [ ] No data loss

### Task 4.3: Verify Data Integrity
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Actions**:
1. Compare record counts (Express vs Django)
2. Verify foreign key relationships
3. Test sample queries
4. Verify user authentication still works
5. Test critical workflows

**Acceptance Criteria**:
- [ ] Record counts match
- [ ] Relationships intact
- [ ] Queries working
- [ ] Authentication working

---

## Phase 5: API Route Migration (Day 3-4)

### Task 5.1: Update Django URLs
**Priority**: P0 - CRITICAL  
**Estimated Time**: 2 hours

**Actions**:
1. Add all new endpoints to `archive/zintli/cookbook/urls.py`
2. Map `/api/*` routes to Django views
3. Ensure backward compatibility with `/api/*` routes
4. Test all routes

**Files to Modify**:
- `archive/zintli/cookbook/urls.py`

**Acceptance Criteria**:
- [ ] All `/api/*` routes working
- [ ] Backward compatibility maintained
- [ ] All routes tested

### Task 5.2: Update Nginx Configuration
**Priority**: P0 - CRITICAL  
**Estimated Time**: 30 minutes

**Actions**:
1. Update nginx to route `/api/*` to Django:18080
2. Remove Express proxy rules
3. Test routing

**Files to Modify**:
- `/etc/nginx/sites-available/zintli.app.conf`

**Acceptance Criteria**:
- [ ] `/api/*` → Django:18080
- [ ] `/api/*` → Django:18080
- [ ] Express routes removed

### Task 5.3: Update Mobile App Configuration
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Actions**:
1. Update `mobile/src/config/api.ts` to point to Django
2. Remove `FASTAPI_BASE_URL` references
3. Update all API endpoint URLs
4. Test mobile app connectivity

**Files to Modify**:
- `mobile/src/config/api.ts`
- `mobile/src/services/backend-api.ts`

**Acceptance Criteria**:
- [ ] Mobile app connects to Django
- [ ] All API calls working
- [ ] Authentication working

---

## Phase 6: Express Decommission (Day 4)

### Task 6.1: Remove Express Routes
**Priority**: P0 - CRITICAL  
**Estimated Time**: 1 hour

**Actions**:
1. Remove all routes from `api/src/index.ts`
2. Remove route files
3. Remove controllers
4. Keep Express codebase for reference (move to archive)

**Files to Modify**:
- `api/src/index.ts`
- Remove: `api/src/api/routes/*`
- Remove: `api/src/api/controllers/*`

**Acceptance Criteria**:
- [ ] All routes removed
- [ ] Express codebase archived
- [ ] No Express dependencies in production

### Task 6.2: Stop Express Container
**Priority**: P0 - CRITICAL  
**Estimated Time**: 10 minutes

**Actions**:
1. Stop Express container
2. Remove from docker-compose.yml
3. Verify Django handles all traffic

**Files to Modify**:
- `docker-compose.yml`

**Acceptance Criteria**:
- [ ] Express container stopped
- [ ] Django handles all API traffic
- [ ] No Express processes running

### Task 6.3: Update Documentation
**Priority**: P1 - HIGH  
**Estimated Time**: 1 hour

**Actions**:
1. Update architecture documentation
2. Update API documentation
3. Update deployment documentation
4. Remove Express references

**Files to Modify**:
- `docs/architecture.md`
- `README.md`
- API documentation

**Acceptance Criteria**:
- [ ] Documentation updated
- [ ] No Express references
- [ ] Django architecture documented

---

## Phase 7: Testing & Validation (Day 4-5)

### Task 7.1: End-to-End Testing
**Priority**: P0 - CRITICAL  
**Estimated Time**: 4 hours

**Test Cases**:
1. Authentication flow
2. User management
3. Organization management
4. Site management
5. Recipe CRUD
6. Supplier management
7. Food/ingredient management
8. Shopping list management
9. Costing calculations
10. Pricing calculations
11. Report generation

**Acceptance Criteria**:
- [ ] All test cases passing
- [ ] No regressions
- [ ] Performance acceptable

### Task 7.2: Mobile App Testing
**Priority**: P0 - CRITICAL  
**Estimated Time**: 2 hours

**Test Cases**:
1. Login/logout
2. Navigation
3. Data loading
4. CRUD operations
5. Offline functionality (if applicable)

**Acceptance Criteria**:
- [ ] Mobile app fully functional
- [ ] No crashes
- [ ] All features working

### Task 7.3: Performance Testing
**Priority**: P1 - HIGH  
**Estimated Time**: 2 hours

**Test Cases**:
1. API response times
2. Database query performance
3. Concurrent user handling
4. Load testing

**Acceptance Criteria**:
- [ ] Response times < 500ms
- [ ] Database queries optimized
- [ ] Handles expected load

---

## Migration Checklist

### Pre-Migration
- [ ] Backup Express database
- [ ] Backup Django database
- [ ] Document current Express API contracts
- [ ] Verify Django models exist
- [ ] Prepare rollback plan

### Phase 1: Infrastructure
- [ ] Django backend running
- [ ] Nginx routing configured
- [ ] Port 18080 free for Django
- [ ] Express port mapping removed

### Phase 2: Core API
- [ ] Authentication migrated
- [ ] User management migrated
- [ ] Organizations migrated
- [ ] Sites migrated
- [ ] Recipes migrated
- [ ] Suppliers migrated
- [ ] Food/ingredients migrated
- [ ] Units migrated
- [ ] Shopping lists migrated

### Phase 3: Professional Features
- [ ] Costing implemented
- [ ] Pricing implemented
- [ ] Uploads implemented
- [ ] Profitability implemented
- [ ] Reconciliation implemented
- [ ] Reports implemented

### Phase 4: Database
- [ ] Express data exported
- [ ] Data imported to Django
- [ ] Data integrity verified

### Phase 5: Routes
- [ ] Django URLs updated
- [ ] Nginx updated
- [ ] Mobile app updated

### Phase 6: Decommission
- [ ] Express routes removed
- [ ] Express container stopped
- [ ] Documentation updated

### Phase 7: Testing
- [ ] End-to-end tests passing
- [ ] Mobile app tested
- [ ] Performance validated

---

## Risk Mitigation

### Risk 1: Data Loss During Migration
**Mitigation**: 
- Full database backups before migration
- Test migration on staging first
- Verify data integrity at each step

### Risk 2: API Contract Mismatches
**Mitigation**:
- Document all Express API contracts
- Test each endpoint after migration
- Maintain backward compatibility where possible

### Risk 3: Mobile App Breaking
**Mitigation**:
- Update mobile app configuration carefully
- Test mobile app thoroughly
- Have rollback plan ready

### Risk 4: Performance Degradation
**Mitigation**:
- Monitor performance during migration
- Optimize Django queries
- Use database indexes

---

## Rollback Plan

If migration fails:

1. **Immediate Rollback**:
   - Stop Django backend
   - Restart Express backend
   - Revert nginx changes
   - Restore Express database from backup

2. **Partial Rollback**:
   - Keep Django for migrated endpoints
   - Keep Express for problematic endpoints
   - Gradually migrate remaining endpoints

3. **Data Rollback**:
   - Restore Express database
   - Verify data integrity
   - Resume operations

---

## Success Criteria

Migration is successful when:

1. ✅ All Express endpoints migrated to Django
2. ✅ All data migrated successfully
3. ✅ Mobile app fully functional
4. ✅ No performance degradation
5. ✅ Express backend decommissioned
6. ✅ Documentation updated
7. ✅ All tests passing

---

## Timeline Summary

| Phase | Duration | Priority |
|-------|----------|----------|
| Phase 1: Infrastructure | Day 1 (1 hour) | P0 |
| Phase 2: Core API | Day 1-2 (12 hours) | P0 |
| Phase 3: Professional Features | Day 2-3 (16 hours) | P1-P2 |
| Phase 4: Database | Day 3 (4 hours) | P0 |
| Phase 5: Routes | Day 3-4 (4 hours) | P0 |
| Phase 6: Decommission | Day 4 (2 hours) | P0 |
| Phase 7: Testing | Day 4-5 (8 hours) | P0 |

**Total Estimated Time**: 4-5 days

---

## Next Steps

1. **Review this plan** with team
2. **Set up staging environment** for testing
3. **Begin Phase 1** immediately
4. **Execute phases sequentially**
5. **Test thoroughly** at each phase
6. **Deploy to production** after validation

---

## Notes

- This is an aggressive timeline - adjust based on team capacity
- Some features may need to be implemented from scratch in Django
- Keep Express codebase archived for reference
- Document any API contract changes
- Communicate changes to mobile app team

