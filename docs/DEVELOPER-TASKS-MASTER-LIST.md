# Developer Tasks - Master Implementation List

## Overview
This document provides a step-by-step task list for implementing the frontend-backend alignment project.

**Total Estimated Time**: 53 hours  
**Priority Levels**: 🔥 URGENT | 🔴 HIGH | 🟡 MEDIUM | 🟢 LOW

---

## PHASE 1: Authentication & Core Features (🔥 URGENT - 15 hours)

### Task 1.1: Implement Authentication Endpoints
**Priority**: 🔥 URGENT  
**Estimated Time**: 4 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Create new authentication endpoints that the mobile app expects for login, logout, refresh, and profile.

**Files to Modify**:
- `zintli/cookbook/views/api.py` - Add `AuthViewSet`
- `zintli/cookbook/urls.py` - Register auth routes

**Implementation Details**:
See `docs/IMPLEMENTATION-PHASE-1-AUTH-AND-CORE.md` section 3

**Acceptance Criteria**:
- [ ] POST `/api/auth/login/` works with email/password
- [ ] POST `/api/auth/logout/` deletes token
- [ ] POST `/api/auth/refresh/` creates new token
- [ ] GET `/api/auth/profile/` returns user data
- [ ] All endpoints tested with curl
- [ ] Mobile app can authenticate successfully

**Testing Commands**:
```bash
# Test login
curl -X POST http://localhost:18080/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "test123"}'

# Test profile
curl -X GET http://localhost:18080/api/auth/profile/ \
  -H "Authorization: Token YOUR_TOKEN_HERE"
```

**Dependencies**: None

---

### Task 1.2: Add Recipe Version Control
**Priority**: 🔥 URGENT  
**Estimated Time**: 6 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement recipe versioning system to track changes, approvals, and allow reverting to previous versions.

**Files to Modify**:
- `zintli/cookbook/models.py` - Add `RecipeVersion` model
- `zintli/cookbook/views/api.py` - Extend `RecipeViewSet`
- Create migration file

**Implementation Details**:
See `docs/IMPLEMENTATION-PHASE-1-AUTH-AND-CORE.md` sections 2 and 4

**Acceptance Criteria**:
- [ ] RecipeVersion model created
- [ ] Migration applied successfully
- [ ] GET `/api/recipe/{id}/versions/` lists all versions
- [ ] POST `/api/recipe/{id}/approve/` approves recipe
- [ ] POST `/api/recipe/{id}/revert/` reverts to older version
- [ ] Recipe changes automatically create new versions
- [ ] All endpoints tested

**Database Schema**:
```sql
CREATE TABLE cookbook_recipeversion (
    id SERIAL PRIMARY KEY,
    recipe_id INTEGER REFERENCES cookbook_recipe(id),
    version_number INTEGER NOT NULL,
    name VARCHAR(255),
    description TEXT,
    ingredients_snapshot JSONB,
    steps_snapshot JSONB,
    approved_by_id INTEGER,
    approved_at TIMESTAMP,
    created_at TIMESTAMP,
    created_by_id INTEGER,
    space_id INTEGER,
    UNIQUE(recipe_id, version_number)
);
```

**Testing Commands**:
```bash
# Create migration
python manage.py makemigrations cookbook

# Apply migration
python manage.py migrate cookbook

# Test endpoints
curl -X GET http://localhost:18080/api/recipe/1/versions/ \
  -H "Authorization: Token YOUR_TOKEN"
```

**Dependencies**: Task 1.1 (for authentication)

---

### Task 1.3: Extend Food/Ingredient API
**Priority**: 🔥 URGENT  
**Estimated Time**: 5 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Add barcode/UPC fields to Food model and implement search and scanning endpoints.

**Files to Modify**:
- `zintli/cookbook/models.py` - Extend `Food` model
- `zintli/cookbook/views/api.py` - Extend `FoodViewSet`
- Create migration file

**Implementation Details**:
See `docs/IMPLEMENTATION-PHASE-1-AUTH-AND-CORE.md` sections 1 and 5

**Acceptance Criteria**:
- [ ] Food model has barcode, upc, tax_type, supplier fields
- [ ] Migration applied successfully
- [ ] GET `/api/food/search/?q=query` searches by name/barcode/UPC
- [ ] POST `/api/food/scan/` looks up by barcode
- [ ] Returns 404 with helpful message if not found
- [ ] All endpoints tested
- [ ] Mobile barcode scanner works

**New Fields**:
```python
barcode = models.CharField(max_length=50, null=True, db_index=True)
upc = models.CharField(max_length=50, null=True, db_index=True)
tax_type = models.CharField(max_length=20, default='low')
pack_size = models.DecimalField(max_digits=10, decimal_places=2, null=True)
pack_unit = models.CharField(max_length=20, null=True)
cost_per_pack = models.DecimalField(max_digits=10, decimal_places=2, null=True)
unit_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True)
```

**Testing Commands**:
```bash
# Test search
curl -X GET "http://localhost:18080/api/food/search/?q=tomato" \
  -H "Authorization: Token YOUR_TOKEN"

# Test barcode scan
curl -X POST http://localhost:18080/api/food/scan/ \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "1234567890123"}'
```

**Dependencies**: Task 1.1

---

## PHASE 2: Organization & Multi-Site Support (🔴 HIGH - 8 hours)

### Task 2.1: Create Organization Model and API
**Priority**: 🔴 HIGH  
**Estimated Time**: 4 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Create Organization model to support multi-organization restaurant groups.

**Files to Create/Modify**:
- `zintli/cookbook/models.py` - Add `Organization` model
- `zintli/cookbook/serializers.py` - Add `OrganizationSerializer`
- `zintli/cookbook/views/api.py` - Add `OrganizationViewSet`
- `zintli/cookbook/urls.py` - Register organization routes
- Create migration file

**Model Structure**:
```python
class Organization(models.Model):
    name = models.CharField(max_length=255)
    type = models.CharField(max_length=100)  # restaurant, catering, etc.
    vat_high = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    vat_low = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**API Endpoints to Create**:
- GET `/api/organizations/` - List all organizations
- POST `/api/organizations/` - Create organization
- GET `/api/organizations/{id}/` - Get organization
- PUT `/api/organizations/{id}/` - Update organization
- DELETE `/api/organizations/{id}/` - Delete organization

**Acceptance Criteria**:
- [ ] Organization model created
- [ ] Migration applied
- [ ] All CRUD endpoints work
- [ ] Serializer includes computed fields (sites_count, users_count, recipes_count)
- [ ] Mobile app can create/list organizations
- [ ] Test data seeded for development

**Dependencies**: Phase 1 complete

---

### Task 2.2: Create Site Model and API
**Priority**: 🔴 HIGH  
**Estimated Time**: 4 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Create Site model to support multiple restaurant locations per organization.

**Files to Create/Modify**:
- `zintli/cookbook/models.py` - Add `Site` model
- `zintli/cookbook/serializers.py` - Add `SiteSerializer`
- `zintli/cookbook/views/api.py` - Add `SiteViewSet`
- `zintli/cookbook/urls.py` - Register site routes
- Create migration file

**Model Structure**:
```python
class Site(models.Model):
    name = models.CharField(max_length=255)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    address = models.TextField()
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    timezone = models.CharField(max_length=50)
    currency = models.CharField(max_length=3)
    tax_region_id = models.IntegerField(null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**API Endpoints to Create**:
- GET `/api/sites/` - List all sites
- POST `/api/sites/` - Create site
- GET `/api/sites/{id}/` - Get site
- PUT `/api/sites/{id}/` - Update site
- DELETE `/api/sites/{id}/` - Delete site

**Acceptance Criteria**:
- [ ] Site model created
- [ ] Linked to Organization
- [ ] Migration applied
- [ ] All CRUD endpoints work
- [ ] Mobile app can manage sites
- [ ] Test data seeded

**Dependencies**: Task 2.1

---

## PHASE 3: Tax Management System (🟡 MEDIUM - 6 hours)

### Task 3.1: Create Tax Models and API
**Priority**: 🟡 MEDIUM  
**Estimated Time**: 6 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement tax region and tax rate system with site-specific overrides.

**Files to Create/Modify**:
- `zintli/cookbook/models.py` - Add `TaxRegion`, `TaxRate`, `SiteTaxOverride` models
- `zintli/cookbook/views/api.py` - Add tax viewsets
- `zintli/cookbook/utils/tax_calculator.py` - Tax calculation logic
- Create migration file

**Models to Create**:
1. TaxRegion - Countries/states with tax jurisdictions
2. TaxRate - Tax rates per region (standard, reduced, zero, none)
3. SiteTaxOverride - Site-specific tax overrides

**API Endpoints**:
- GET `/api/tax-regions/`
- GET `/api/tax-rates/`
- PUT `/api/tax-rates/{id}/`
- GET `/api/sites/{id}/tax-rates/`
- POST `/api/sites/{id}/tax-overrides/`
- DELETE `/api/sites/{id}/tax-overrides/{type}/`

**Acceptance Criteria**:
- [ ] All tax models created
- [ ] Default tax regions seeded (NL, US, CA)
- [ ] Tax calculation logic works
- [ ] Site-specific overrides apply correctly
- [ ] Endpoints tested
- [ ] Mobile tax settings screen works

**Dependencies**: Task 2.2

---

## PHASE 4: Production Tracking (🟡 MEDIUM - 6 hours)

### Task 4.1: Create Production Batch System
**Priority**: 🟡 MEDIUM  
**Estimated Time**: 6 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement production batch tracking for MEP and batch production.

**Files to Create/Modify**:
- `zintli/cookbook/models.py` - Add `ProductionBatch` model
- `zintli/cookbook/views/api.py` - Add `ProductionViewSet`
- `zintli/cookbook/utils/production_analytics.py` - Analytics logic
- Create migration file

**Model Structure**:
```python
class ProductionBatch(models.Model):
    recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE)
    batch_number = models.CharField(max_length=50, unique=True)
    planned_quantity = models.DecimalField(max_digits=10, decimal_places=2)
    actual_quantity = models.DecimalField(max_digits=10, decimal_places=2, null=True)
    unit = models.CharField(max_length=20)
    yield_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    production_date = models.DateField()
    completed_at = models.DateTimeField(null=True)
    notes = models.TextField(null=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

**API Endpoints**:
- GET `/api/production/mep/`
- GET `/api/production/batches/`
- POST `/api/production/batches/`
- PUT `/api/production/batches/{id}/`
- GET `/api/production/batches/{id}/analytics/`

**Acceptance Criteria**:
- [ ] ProductionBatch model created
- [ ] Batch number is auto-generated
- [ ] Yield calculations work
- [ ] Analytics endpoint returns correct data
- [ ] Mobile production screen works

**Dependencies**: Tasks 1.2, 2.2

---

## PHASE 5: Invoice Management (🟡 MEDIUM - 8 hours)

### Task 5.1: Create Invoice System
**Priority**: 🟡 MEDIUM  
**Estimated Time**: 8 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement invoice management with shopping list matching.

**Files to Create/Modify**:
- `zintli/cookbook/models.py` - Add `Invoice`, `InvoiceLineItem` models
- `zintli/cookbook/views/api.py` - Add `InvoiceViewSet`
- `zintli/cookbook/utils/invoice_matcher.py` - Matching logic
- Create migration file

**Models to Create**:
1. Invoice - Header with supplier, dates, totals, status
2. InvoiceLineItem - Line items with quantities and prices

**API Endpoints**:
- GET `/api/invoices/`
- POST `/api/invoices/`
- GET `/api/invoices/{id}/`
- PUT `/api/invoices/{id}/`
- DELETE `/api/invoices/{id}/`
- POST `/api/invoices/{id}/approve/`
- POST `/api/invoices/{id}/match-shopping-list/`
- POST `/api/invoices/{id}/resolve-discrepancies/`

**Acceptance Criteria**:
- [ ] Invoice models created
- [ ] Approval workflow works
- [ ] Shopping list matching implemented
- [ ] Discrepancy detection works
- [ ] Status transitions validated
- [ ] Mobile invoice screens work

**Dependencies**: Task 2.2, existing shopping list functionality

---

## PHASE 6: Analytics & Reporting (🟢 LOW - 10 hours)

### Task 6.1: Create Expense Analytics
**Priority**: 🟢 LOW  
**Estimated Time**: 4 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement expense analytics aggregation and reporting.

**Files to Create/Modify**:
- `zintli/cookbook/views/api.py` - Add `ExpenseAnalyticsViewSet`
- `zintli/cookbook/utils/analytics.py` - Analytics calculations

**API Endpoints**:
- GET `/api/expense-analytics/`
- GET `/api/expense-analytics/suppliers/`
- GET `/api/expense-analytics/trends/`
- GET `/api/expense-analytics/budget-variance/`

**Acceptance Criteria**:
- [ ] Analytics endpoints created
- [ ] Calculations are accurate
- [ ] Performance is acceptable (<1s)
- [ ] Mobile analytics screens show data

**Dependencies**: Task 5.1 (needs invoice data)

---

### Task 6.2: Create Business Reports
**Priority**: 🟢 LOW  
**Estimated Time**: 6 hours  
**Assigned To**: _____________  
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

**Description**:
Implement business intelligence reports.

**Files to Create/Modify**:
- `zintli/cookbook/views/api.py` - Add `ReportsViewSet`
- `zintli/cookbook/utils/reports.py` - Report generation logic

**API Endpoints**:
- GET `/api/reports/cost-summary/`
- GET `/api/reports/supplier-performance/`
- GET `/api/reports/production-efficiency/`
- GET `/api/reports/profit-margin/`

**Acceptance Criteria**:
- [ ] All 4 report endpoints work
- [ ] Reports include charts data
- [ ] Date filtering works
- [ ] Site filtering works
- [ ] Mobile reports render correctly

**Dependencies**: Tasks 4.1, 5.1

---

## DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Database backup created
- [ ] Migration plan reviewed
- [ ] Rollback plan tested
- [ ] API documentation updated
- [ ] Mobile app updated and tested
- [ ] Performance benchmarks met
- [ ] Security review completed

### Deployment Steps
1. [ ] Create database backup
2. [ ] Deploy code to staging
3. [ ] Run migrations on staging
4. [ ] Test all endpoints on staging
5. [ ] Test mobile app against staging
6. [ ] Get stakeholder approval
7. [ ] Schedule production deployment
8. [ ] Deploy to production
9. [ ] Run migrations on production
10. [ ] Verify all systems operational
11. [ ] Monitor for 24 hours

### Post-Deployment
- [ ] Verify mobile app works in production
- [ ] Check error logs
- [ ] Monitor performance metrics
- [ ] Collect user feedback
- [ ] Document any issues
- [ ] Create post-mortem if needed

---

## PROGRESS TRACKING

| Phase | Tasks | Est. Hours | Status | Completion % |
|-------|-------|------------|--------|--------------|
| Phase 1 | 3 | 15 | ⬜ | 0% |
| Phase 2 | 2 | 8 | ⬜ | 0% |
| Phase 3 | 1 | 6 | ⬜ | 0% |
| Phase 4 | 1 | 6 | ⬜ | 0% |
| Phase 5 | 1 | 8 | ⬜ | 0% |
| Phase 6 | 2 | 10 | ⬜ | 0% |
| **Total** | **10** | **53** | ⬜ | **0%** |

---

## CONTACT & SUPPORT

**Technical Questions**: Backend Team Lead  
**Business Questions**: Product Manager  
**Blockers**: Report in daily standup or Slack #backend-frontend-alignment

**Documentation**:
- Developer Story: `docs/DEVELOPER-STORY-FRONTEND-BACKEND-ALIGNMENT.md`
- Phase 1 Details: `docs/IMPLEMENTATION-PHASE-1-AUTH-AND-CORE.md`
- API Testing: Use Swagger docs at `/docs/api/`

---

**Last Updated**: October 12, 2025  
**Document Version**: 1.0  
**Next Review**: After Phase 1 completion

