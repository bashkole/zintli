# Quickstart Guide: Django Admin Management Interface

**Date**: December 5, 2025  
**Feature**: 001-django-admin-management  
**Purpose**: Developer setup, testing, and deployment guide for implementing the Django admin management interface

## Prerequisites

### System Requirements
- Docker and Docker Compose installed
- Python 3.11+ (for local development/testing)
- PostgreSQL 16 client tools (for database inspection)
- Git (branch `001-django-admin-management` checked out)

### Knowledge Requirements
- Django 4.2 admin framework
- Django ORM and migrations
- PostgreSQL JSON fields
- Python testing with pytest

## Quick Start (5 Minutes)

### 1. Start Development Environment

```bash
cd /var/www/vhosts/zintli.app/httpdocs

# Start Django container (already configured in docker-compose.yml)
docker-compose up django postgres redis

# Wait for containers to be healthy
docker-compose ps
```

Expected output:
```
NAME                STATUS
zintli-django       Up (healthy)
zintli-postgres     Up (healthy)
zintli-redis        Up
```

### 2. Access Django Admin

**URL**: http://localhost:18080/admin/

**Test Login Credentials** (if not already created):
```bash
docker exec -it zintli-django bash
source /opt/recipes/venv/bin/activate
python manage.py createsuperuser
# Follow prompts to create admin user
```

### 3. Verify Current State

**Check What's Currently in Admin**:
- ✅ Spaces (Organizations) - visible
- ✅ Recipes, Food, Ingredients - visible
- ❌ Organizations - NOT registered (to be added)
- ❌ Users - visible but add disabled (to be re-enabled)
- ❌ Groups - unregistered (to be re-enabled)

**Location to Modify**: `.archive/zintli/cookbook/admin.py`

## Development Workflow

### Branch Strategy

```bash
# Verify you're on the feature branch
git branch
# Should show: * 001-django-admin-management

# Create working branches for subtasks
git checkout -b 001-django-admin-management-csvuploadlog-model
# Implement CSVUploadLog model
git add .
git commit -m "Add CSVUploadLog model for CSV import tracking"

git checkout 001-django-admin-management
git merge 001-django-admin-management-csvuploadlog-model
```

### Implementation Phases

#### Phase 1: Add CSVUploadLog Model (P1)

**Files to Modify**:
1. `.archive/zintli/cookbook/models.py` - Add model
2. Create migration
3. Run migration

**Steps**:
```bash
# Enter Django container
docker exec -it zintli-django bash
source /opt/recipes/venv/bin/activate
cd /opt/recipes

# Add CSVUploadLog model to cookbook/models.py (see data-model.md)

# Create migration
python manage.py makemigrations cookbook --name add_csvuploadlog

# Review migration
cat cookbook/migrations/0XXX_add_csvuploadlog.py

# Apply migration
python manage.py migrate cookbook

# Verify table created
python manage.py dbshell
\d cookbook_csvuploadlog
\q
```

**Verification**:
```python
python manage.py shell
from cookbook.models import CSVUploadLog
CSVUploadLog.objects.count()  # Should return 0
```

#### Phase 2: Register Organization in Admin (P1)

**Files to Modify**:
1. `.archive/zintli/cookbook/admin.py`

**Code to Add**:
```python
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'created_at', 'user_count')
    list_filter = ('is_active', 'created_at')
    search_fields = ('name', 'description')
    readonly_fields = ('created_at', 'created_by')
    
    def user_count(self, obj):
        return obj.users.count()
    user_count.short_description = 'Users'
    
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.prefetch_related('users')

admin.site.register(Organization, OrganizationAdmin)
```

**Testing**:
1. Restart Django container: `docker-compose restart django`
2. Navigate to http://localhost:18080/admin/
3. Verify "Organizations" appears in admin sidebar
4. Click "Organizations" → "Add Organization"
5. Create test organization
6. Verify it appears in list with user count

#### Phase 3: Re-enable User Creation (P2)

**Files to Modify**:
1. `.archive/zintli/cookbook/admin.py`

**Changes**:
```python
class CustomUserAdmin(UserAdmin):
    # REMOVE this method (lines 26-27):
    # def has_add_permission(self, request, obj=None):
    #     return False
    
    def save_model(self, request, obj, form, change):
        if not change:  # New user
            obj.set_unusable_password()
            super().save_model(request, obj, form, change)
            # TODO: Call send_password_reset_email(obj) after implementing
        else:
            super().save_model(request, obj, form, change)
```

**Testing**:
1. Restart Django
2. Admin → Users → Add User
3. Fill in username, email, first/last name
4. Save
5. Verify user created (password unusable)
6. Verify "send password reset email" triggered (log check)

#### Phase 4: Re-enable Groups (P3)

**Files to Modify**:
1. `.archive/zintli/cookbook/admin.py`

**Changes**:
```python
# REMOVE this line (line 33):
# admin.site.unregister(Group)

# Groups will use default GroupAdmin (no custom admin needed)
```

**Testing**:
1. Restart Django
2. Verify "Groups" appears in admin
3. Add Group → Create test group (e.g., "Procurement Managers")
4. Assign permissions
5. Verify group appears in User admin when editing users

#### Phase 5: Install django-import-export (P4)

**Files to Modify**:
1. `.archive/zintli/requirements.txt`
2. `.archive/zintli/recipes/settings.py`

**Steps**:
```bash
# Add to requirements.txt
echo "django-import-export==3.3.1" >> .archive/zintli/requirements.txt

# Rebuild Docker image
docker-compose build django

# Restart container
docker-compose up -d django

# Add to INSTALLED_APPS in settings.py
INSTALLED_APPS = [
    # ... existing apps ...
    'import_export',
]

# Restart Django
docker-compose restart django
```

**Verification**:
```python
docker exec -it zintli-django bash
source /opt/recipes/venv/bin/activate
python -c "import import_export; print(import_export.__version__)"
# Should print: 3.3.1
```

#### Phase 6: Create CSV Import Resources (P4)

**Files to Create**:
1. `.archive/zintli/cookbook/admin_resources.py` (new file)

**Code** (see research.md for full implementation):
```python
from import_export import resources, fields
from import_export.widgets import ForeignKeyWidget
from .models import Food, Ingredient, Unit, Space

class FoodResource(resources.ModelResource):
    space = fields.Field(
        column_name='organization',
        attribute='space',
        widget=ForeignKeyWidget(Space, 'name')
    )
    
    class Meta:
        model = Food
        fields = ('name', 'description', 'preferred_unit', 'space')
        import_id_fields = ['name', 'space']
        skip_unchanged = True
        report_skipped = True
    
    def before_import_row(self, row, **kwargs):
        # Validation logic
        pass
```

**Testing**:
```bash
python manage.py shell
from cookbook.admin_resources import FoodResource
resource = FoodResource()
print(resource.fields)  # Should show field mappings
```

#### Phase 7: Add CSV Import to Admin (P4)

**Files to Modify**:
1. `.archive/zintli/cookbook/admin.py`

**Changes**:
```python
from import_export.admin import ImportExportModelAdmin
from .admin_resources import FoodResource

class FoodAdmin(TreeAdmin, ImportExportModelAdmin):
    resource_class = FoodResource
    # ... existing configuration ...
```

**Testing**:
1. Restart Django
2. Admin → Food → Import (button appears top-right)
3. Upload sample CSV (see contracts/csv-formats.md)
4. Verify import preview
5. Confirm import
6. Verify records created

### Running Tests

```bash
docker exec -it zintli-django bash
source /opt/recipes/venv/bin/activate
cd /opt/recipes

# Run all tests
pytest cookbook/tests/test_admin_*.py -v

# Run specific test file
pytest cookbook/tests/test_admin_organization.py -v

# Run with coverage
pytest --cov=cookbook.admin --cov-report=html
```

**Test Structure**:
```
cookbook/tests/
├── test_admin_organization.py    # Organization admin tests
├── test_admin_user.py             # User admin tests (password reset)
├── test_admin_csv_upload.py       # CSV import tests
├── test_admin_bulk_forms.py       # Bulk form tests
└── test_admin_nutrition.py        # Nutritional value tests
```

## Database Management

### Migrations

```bash
# Create migration
python manage.py makemigrations cookbook --name descriptive_name

# Review migration SQL (don't apply yet)
python manage.py sqlmigrate cookbook 0XXX

# Apply migration
python manage.py migrate cookbook

# Rollback migration
python manage.py migrate cookbook 0YYY  # Previous migration number
```

### Database Inspection

```bash
# Connect to database
docker exec -it zintli-postgres psql -U zintli -d zintli_dev

# List tables
\dt cookbook_*

# Describe table
\d cookbook_csvuploadlog

# Query data
SELECT * FROM cookbook_organization;
SELECT * FROM cookbook_csvuploadlog ORDER BY created_at DESC LIMIT 10;

# Check indexes
\di cookbook_csvuploadlog*

# Exit
\q
```

### Sample Data Creation

```python
docker exec -it zintli-django bash
source /opt/recipes/venv/bin/activate
python manage.py shell

from cookbook.models import Organization, Space
from django.contrib.auth.models import User

# Create sample organization
admin = User.objects.get(username='admin')
org = Organization.objects.create(
    name="Test Restaurant Group",
    description="Sample organization for testing",
    is_active=True,
    created_by=admin
)

# Create associated space
space = Space.objects.create(
    name="Test Restaurant Main Space",
    organization=org,
    created_by=admin
)

print(f"Created: {org}")
print(f"Space: {space}")
```

## Debugging

### Enable Django Debug Toolbar

**Add to settings.py** (development only):
```python
if DEBUG:
    INSTALLED_APPS += ['debug_toolbar']
    MIDDLEWARE.insert(0, 'debug_toolbar.middleware.DebugToolbarMiddleware')
    INTERNAL_IPS = ['127.0.0.1', 'localhost']
```

### View Admin Logs

```bash
# Django logs
docker logs zintli-django --tail=100 -f

# PostgreSQL logs
docker logs zintli-postgres --tail=100 -f

# Filter for errors
docker logs zintli-django 2>&1 | grep ERROR
```

### Django Shell Debugging

```python
python manage.py shell

# Test admin registration
from django.contrib import admin
from cookbook.models import Organization

# Check if registered
print(admin.site.is_registered(Organization))  # Should be True

# List all registered models
for model, model_admin in admin.site._registry.items():
    print(f"{model.__name__}: {model_admin.__class__.__name__}")

# Test CSV import
from cookbook.admin_resources import FoodResource
from tablib import Dataset

dataset = Dataset(['name', 'category'], headers=['name', 'category'])
dataset.append(['Test Food', 'Produce'])

resource = FoodResource()
result = resource.import_data(dataset, dry_run=True)
print(result.has_errors())
print(result.totals)
```

## Common Issues

### Issue: Migration Conflicts
**Symptom**: `Conflicting migrations detected`
**Solution**:
```bash
python manage.py migrate cookbook --merge
python manage.py makemigrations cookbook --merge
```

### Issue: Admin Not Showing Organization
**Symptom**: Organization not in admin sidebar
**Solution**:
1. Check `admin.site.register(Organization, OrganizationAdmin)` is present
2. Restart Django: `docker-compose restart django`
3. Clear browser cache and cookies
4. Check Django logs for registration errors

### Issue: CSV Import Button Not Appearing
**Symptom**: Import button missing in Food admin
**Solution**:
1. Verify django-import-export installed: `pip show django-import-export`
2. Check INSTALLED_APPS includes 'import_export'
3. Verify FoodAdmin inherits from `ImportExportModelAdmin`
4. Restart Django

### Issue: Password Reset Email Not Sending
**Symptom**: User created but no email sent
**Solution**:
1. Check email settings in settings.py
2. Verify EMAIL_BACKEND configured (use console backend for dev)
3. Check Django logs for email errors
4. Test with: `python manage.py sendtestemail admin@example.com`

## Performance Testing

### CSV Import Benchmarking

**Script**: `cookbook/tests/benchmark_csv_import.py`
```python
import time
from django.test import TestCase
from cookbook.admin_resources import FoodResource
from tablib import Dataset

def benchmark_import(rows):
    dataset = Dataset()
    dataset.headers = ['name', 'category']
    for i in range(rows):
        dataset.append([f'Product {i}', 'Produce'])
    
    resource = FoodResource()
    start = time.time()
    result = resource.import_data(dataset, dry_run=False)
    duration = time.time() - start
    
    print(f"Imported {rows} rows in {duration:.2f}s ({rows/duration:.0f} rows/sec)")
    return duration

# Run benchmarks
benchmark_import(100)    # Should be < 1s
benchmark_import(500)    # Should be < 10s (target: <120s per spec)
benchmark_import(1000)   # Should be < 30s
benchmark_import(10000)  # Should be < 5min
```

**Run**:
```bash
python manage.py test cookbook.tests.benchmark_csv_import --keepdb
```

## Deployment Checklist

Before merging to main:

- [ ] All migrations created and applied
- [ ] All tests passing (pytest shows 100% pass rate)
- [ ] Admin interfaces accessible and functional
- [ ] CSV import tested with sample files (100, 500, 1000 rows)
- [ ] Rollback functionality tested
- [ ] Password reset email workflow tested
- [ ] User documentation updated
- [ ] Sample CSV files created
- [ ] Performance benchmarks meet targets (SC-003, SC-006)
- [ ] Security review (no password transmission, CSRF enabled)
- [ ] Code reviewed by team member

## Next Steps

1. **Generate Tasks**: Run `/speckit.tasks` to break down into implementation tasks
2. **Start Development**: Follow phases 1-7 above
3. **Continuous Testing**: Run tests after each phase
4. **Integration Testing**: Test full workflow (org → users → CSV upload)
5. **Documentation**: Update user-facing admin guide

## Resources

- [Django Admin Documentation](https://docs.djangoproject.com/en/4.2/ref/contrib/admin/)
- [django-import-export Documentation](https://django-import-export.readthedocs.io/)
- [Feature Spec](./spec.md)
- [Data Model](./data-model.md)
- [Research Notes](./research.md)
- [CSV Formats](./contracts/csv-formats.md)

## Support

Questions or issues during development:
1. Check this quickstart guide
2. Review [research.md](./research.md) for patterns
3. Inspect existing admin.py for similar patterns
4. Check Django and django-import-export documentation
5. Review test files for examples

