# Architecture Correction Plan
**Created by**: Winston (Architect)  
**Date**: December 5, 2025  
**Priority**: CRITICAL

---

## Problem Statement

The project architecture is in a confused state with **conflicting technologies** deployed:
- Django backend running but migrations NOT applied
- Prisma tables created in Django's database
- Mobile app pointing to wrong endpoints
- Documentation suggesting Prisma when Django is the correct choice

## Correct Architecture (Per Project Requirements)

```
Mobile App (React Native)
    ↓
Django REST API (Python)
    ↓
Django ORM
    ↓
PostgreSQL Database
```

## Correction Steps

### Phase 1: Clean Database (CRITICAL)

**Action**: Drop Prisma tables and apply Django migrations

```bash
# Step 1: Backup current database (empty but safe practice)
docker exec zintli_db pg_dump -U djangouser djangodb > backup_before_correction.sql

# Step 2: Drop all Prisma tables
docker exec zintli_db psql -U djangouser -d djangodb -c "
DROP TABLE IF EXISTS _prisma_migrations CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS suppliers CASCADE;
DROP TABLE IF EXISTS recipes CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS email_verification_tokens CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS user_location_assignments CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS supplier_products CASCADE;
DROP TABLE IF EXISTS supplier_accounts CASCADE;
DROP TABLE IF EXISTS supplier_prices CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS order_lines CASCADE;
DROP TABLE IF EXISTS deliveries CASCADE;
DROP TABLE IF EXISTS delivery_lines CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS credit_notes CASCADE;
DROP TABLE IF EXISTS price_changes CASCADE;
DROP TABLE IF EXISTS price_alerts CASCADE;
DROP TABLE IF EXISTS performance_metrics CASCADE;
DROP TABLE IF EXISTS recipe_costs CASCADE;
DROP TABLE IF EXISTS sales_records CASCADE;
DROP TABLE IF EXISTS sales_uploads CASCADE;
DROP TABLE IF EXISTS stock_records CASCADE;
DROP TABLE IF EXISTS stock_uploads CASCADE;
DROP TABLE IF EXISTS cost_reports CASCADE;
"

# Step 3: Apply Django migrations
docker exec zintli_backend python manage.py migrate

# Step 4: Create Django superuser
docker exec -it zintli_backend python manage.py createsuperuser
```

**Expected Result**: Database with `cookbook_*` tables created by Django

### Phase 2: Revert Mobile App Changes

**Action**: Fix mobile app to use Django endpoints

**File**: `mobile/src/services/backend-api.ts`

Revert these methods to use Django endpoints:
- `getOrganizations()` → `/api/organization/` (NOT `/api/organization/`)
- `getUsers()` → `/api/user/` (NOT `/api/user/`)
- `getSites()` → `/api/site/` (NOT `/api/site/`)

**File**: `mobile/src/config/api.ts`

Ensure `DJANGO_BASE_URL` is the primary configuration:
```typescript
export const API_CONFIG = {
  DJANGO_BASE_URL: 'https://zintli.app',
  // Remove or deprecate MODERN_BASE_URL references
};
```

### Phase 3: Remove Express/Prisma Confusion

**Action**: Archive or remove Express API components

1. **Archive Prisma Schema**:
   ```bash
   mv api/prisma api/.archive_prisma_not_used
   ```

2. **Document Deprecation**:
   Create `api/DEPRECATED.md` explaining Express API is not used

3. **Update Documentation**:
   - Delete `docs/DATABASE-ARCHITECTURE-EXPLAINED.md` (incorrect)
   - Delete `docs/ORGANIZATION-ISSUE-SUMMARY.md` (incorrect)
   - Keep `DJANGO-MIGRATION-PLAN.md` (correct)

### Phase 4: Verify Django Endpoints

**Action**: Test all Django endpoints mobile app needs

```bash
# Test organization endpoint
curl -X GET http://localhost:18080/api/organization/ \
  -H "Authorization: Token YOUR_TOKEN"

# Test user endpoint  
curl -X GET http://localhost:18080/api/user/ \
  -H "Authorization: Token YOUR_TOKEN"

# Test site endpoint
curl -X GET http://localhost:18080/api/site/ \
  -H "Authorization: Token YOUR_TOKEN"
```

### Phase 5: Create Initial Django Data

**Action**: Use Django admin or management commands

```bash
# Option 1: Django Admin Panel
# Navigate to http://localhost:18080/admin/
# Login with superuser credentials
# Create: Organizations, Users, Sites through UI

# Option 2: Django Management Command (create if needed)
docker exec zintli_backend python manage.py shell <<EOF
from cookbook.models import Space, UserSpace
from django.contrib.auth.models import User

# Create organization (Space in Django)
space = Space.objects.create(name='Default Organization')

# Create admin user's space association
admin = User.objects.get(username='admin')
UserSpace.objects.create(
    user=admin,
    space=space,
    active=True,
    groups=['admin']
)
EOF
```

## Verification Checklist

- [ ] Prisma tables dropped from database
- [ ] Django migrations applied successfully
- [ ] `cookbook_*` tables exist in database
- [ ] Django superuser created
- [ ] Mobile app reverted to Django endpoints
- [ ] Django endpoints return data (after creating initial records)
- [ ] Express/Prisma documentation removed or marked deprecated
- [ ] Mobile app can list organizations from Django API

## Timeline

- **Phase 1-2**: 30 minutes (database cleanup + mobile app fixes)
- **Phase 3**: 15 minutes (documentation cleanup)
- **Phase 4**: 15 minutes (endpoint verification)
- **Phase 5**: 15 minutes (create initial data)

**Total**: ~1.5 hours to restore correct Django architecture

## Success Criteria

1. ✅ Only `cookbook_*` tables in database (Django)
2. ✅ Mobile app connects to Django endpoints
3. ✅ Organizations, users, sites manageable via Django admin
4. ✅ No references to Prisma/Express as primary backend
5. ✅ Clear documentation stating Django is the backend

---

**Next Step**: Execute Phase 1 - Clean database and apply Django migrations

