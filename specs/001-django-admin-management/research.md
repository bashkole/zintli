# Research: Django Admin Management Interface

**Date**: December 5, 2025  
**Feature**: 001-django-admin-management  
**Purpose**: Document technology choices, patterns, and best practices for implementing the Django admin management interface

## Research Areas

### 1. CSV Import/Export Library Selection

**Decision**: Use `django-import-export` version 3.3+

**Rationale**:
- Mature library (8+ years, 200k+ downloads/month)
- Built-in admin integration with ModelAdmin mixins
- Comprehensive validation hooks (`before_import_row`, `after_import_row`, `skip_row`)
- Error reporting with row-level detail
- Dry-run mode for validation before commit
- Export functionality (bonus - can download error CSVs)
- Transaction support (rollback on errors)
- Format agnostic (CSV, XLSX, JSON, etc.)

**Alternatives Considered**:
- **Custom CSV parsing with Python csv module**: Rejected - reinventing the wheel, no validation framework
- **pandas DataFrame processing**: Rejected - heavyweight dependency, overkill for row-by-row validation
- **django-admin-csvimport**: Rejected - unmaintained, last update 2019

**Implementation Pattern**:
```python
from import_export import resources, fields
from import_export.admin import ImportExportModelAdmin

class FoodResource(resources.ModelResource):
    class Meta:
        model = Food
        skip_unchanged = True
        report_skipped = True
        import_id_fields = ['name']  # For duplicate detection
        
    def before_import_row(self, row, **kwargs):
        # Custom validation logic
        pass
```

**References**:
- https://django-import-export.readthedocs.io/
- https://github.com/django-import-export/django-import-export

---

### 2. Rollback Implementation Strategy

**Decision**: Snapshot-based rollback using PostgreSQL JSONField with 24-hour retention

**Rationale**:
- Simple to implement - store original values before modification
- Fast restore - just revert JSON back to model instances
- Queryable - can inspect what changed
- PostgreSQL JSONField is efficient for structured data
- 24-hour window balances safety with storage costs
- No transaction log complexity

**Implementation Pattern**:
```python
class CSVUploadLog(models.Model):
    # ... other fields ...
    rollback_snapshot = models.JSONField(null=True, blank=True)
    # Structure: {"created": [list of IDs], "updated": {id: {old_values}}, "deleted": {id: {values}}}
    
    def create_snapshot(self, created_ids, updated_records, deleted_records):
        self.rollback_snapshot = {
            "created": created_ids,
            "updated": {r.id: model_to_dict(r) for r in updated_records},
            "deleted": {r.id: model_to_dict(r) for r in deleted_records}
        }
        self.save()
    
    def perform_rollback(self):
        # Reverse operations: delete created, restore updated, recreate deleted
        with transaction.atomic():
            Food.objects.filter(id__in=self.rollback_snapshot['created']).delete()
            for obj_id, old_values in self.rollback_snapshot['updated'].items():
                Food.objects.filter(id=obj_id).update(**old_values)
            # ...
```

**Alternatives Considered**:
- **Django Reversion**: Rejected - adds overhead to all model saves, overkill for CSV-only rollback
- **Database transaction log parsing**: Rejected - database-specific, complex
- **Append-only event log**: Rejected - storage overhead, query complexity

**Storage Considerations**:
- Average product JSON: ~1KB
- 10,000 products: ~10MB per import
- With 24-hour retention and estimated 10 imports/day: ~100MB transient storage
- Cleanup job runs daily to purge snapshots older than 24 hours

---

### 3. Password Reset Link Workflow

**Decision**: Use Django's built-in `PasswordResetTokenGenerator` with email via django-allauth

**Rationale**:
- Django's token generator is cryptographically secure
- Tokens are time-limited (default 3 days, configurable)
- Tokens are single-use (invalidated after password set)
- allauth already configured for email sending
- No password transmission over email (security best practice)

**Implementation Pattern**:
```python
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail

def send_password_reset_email(user):
    token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    reset_link = f"{settings.SITE_URL}/reset-password/{uid}/{token}/"
    
    send_mail(
        subject="Set your password",
        message=f"Click here to set your password: {reset_link}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
    )
```

**Alternatives Considered**:
- **Temporary random password**: Rejected - password transmission via email is insecure
- **Admin sets permanent password**: Rejected - user has no control, password may be shared
- **Third-party service (SendGrid, Mailgun)**: Not needed - allauth handles email

**Email Template**:
- Subject: "Welcome to [Platform] - Set Your Password"
- Body: Personalized greeting, reset link, link expiry notice, support contact
- HTML and plain text versions

---

### 4. Django Admin Bulk Form Patterns

**Decision**: Use Django formsets with custom ModelAdmin add/change views

**Rationale**:
- Formsets are Django's native solution for multiple forms on one page
- `modelformset_factory` generates forms from models automatically
- Validation is per-form (individual error display)
- Can dynamically add/remove rows with JavaScript
- Integrates with Django admin change_view pattern

**Implementation Pattern**:
```python
from django.forms import modelformset_factory

FoodFormSet = modelformset_factory(
    Food,
    fields=['name', 'category', 'preferred_unit'],
    extra=5,  # Start with 5 blank rows
    can_delete=True
)

class BulkFoodAdmin(admin.ModelAdmin):
    def bulk_add_view(self, request):
        if request.method == 'POST':
            formset = FoodFormSet(request.POST)
            if formset.is_valid():
                formset.save()
                # Show success message
        else:
            formset = FoodFormSet(queryset=Food.objects.none())
        return render(request, 'admin/bulk_add_food.html', {'formset': formset})
```

**JavaScript Enhancement**:
- "Add 5 More Rows" button duplicates empty forms
- Delete checkbox per row (formset provides this)
- Client-side validation for required fields
- No page reload needed for adding rows

**Alternatives Considered**:
- **Third-party library (django-dynamic-formset)**: Rejected - adds dependency for simple functionality
- **Custom AJAX forms**: Rejected - more complex than formsets, unnecessary
- **Inline admin**: Rejected - requires parent model, not suitable for top-level bulk entry

---

### 5. Nutritional Value Standardization

**Decision**: Store all values as per-100g/100ml in NutritionInformation model, use UnitConversion for normalization

**Rationale**:
- Existing UnitConversion model already handles equivalences (1 egg = 50g)
- Per-100g is international standard (Codex Alimentarius, EU regulations)
- Simplifies comparison across products
- Recipe calculations scale naturally (ingredient amount * nutrition per 100g)
- Database queries are simple (no runtime conversion needed)

**Implementation Pattern**:
```python
class NutritionalValueNormalizer:
    def normalize_to_100g(self, value, amount, unit, food):
        """Convert nutritional value to per-100g standard"""
        # Get equivalence: e.g., 1 egg = 50g
        conversion = UnitConversion.objects.get(food=food, base_unit=unit)
        grams_per_unit = conversion.converted_amount
        
        # Calculate per-100g
        total_grams = amount * grams_per_unit
        normalized_value = (value / total_grams) * 100
        return normalized_value
    
    def save_nutrition(self, food, calories, protein, carbs, fat, amount, unit):
        nutrition = NutritionInformation.objects.create(
            food=food,
            calories=self.normalize_to_100g(calories, amount, unit, food),
            proteins=self.normalize_to_100g(protein, amount, unit, food),
            carbohydrates=self.normalize_to_100g(carbs, amount, unit, food),
            fats=self.normalize_to_100g(fat, amount, unit, food),
            space=food.space
        )
```

**CSV Upload Handling**:
- CSV can include optional columns: `nutrition_amount`, `nutrition_unit`
- If provided, values are normalized using above logic
- If not provided, assume values are already per-100g
- Validation: amount > 0, unit exists in UnitConversion

**Display in Admin**:
- Show as "per 100g" label in admin forms
- Optional: show calculated per-serving values read-only

**Alternatives Considered**:
- **Store as-entered, convert on query**: Rejected - runtime overhead, complex queries
- **Store both normalized and original**: Rejected - data duplication, sync issues
- **Per-serving only**: Rejected - serving sizes vary, hard to compare products

---

### 6. Super-Admin Access Model

**Decision**: All Django admin users have cross-organization access (is_superuser=True or is_staff=True with appropriate permissions)

**Rationale**:
- Django admin is for platform administrators, not end users
- End users use the mobile/web application, not Django admin
- Cross-org access needed for support, data migrations, reporting
- Scoped access (django-scopes) still applies to application-level API
- Follows Django admin convention (staff users manage all data)

**Implementation Pattern**:
```python
# In admin.py registration
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'created_at', 'user_count']
    list_filter = ['is_active']
    search_fields = ['name', 'description']
    
    def get_queryset(self, request):
        # Super-admins see all organizations (no scoping)
        qs = super().get_queryset(request)
        return qs  # No filtering by organization
    
    def user_count(self, obj):
        return obj.users.count()
    user_count.short_description = 'Users'
```

**CSV Upload Organization Assignment**:
- Add organization dropdown to CSV upload form
- Admin selects which organization the products belong to
- Default: None (must select explicitly for clarity)

**Security Considerations**:
- Audit logging: all admin actions logged with user, timestamp, changes
- Require staff status + specific permissions (not just is_superuser)
- Document organization selection requirement for CSV uploads

**Alternatives Considered**:
- **Organization-scoped admin users**: Rejected - requires separate admin sites per org, complex
- **Mixed access (some admins scoped, some not)**: Rejected - confusing permission model
- **Application-level admin UI**: Rejected - out of scope, Django admin sufficient for platform ops

---

## Best Practices Applied

### Django Admin Customization
- Use `ModelAdmin` subclasses, not monkey-patching
- Override `get_queryset()` for filtering, not raw SQL
- Use `list_display`, `list_filter`, `search_fields` for UX
- Provide `short_description` for custom display methods
- Use `readonly_fields` for calculated values

### CSV Import Security
- Validate all input (type, format, constraints)
- Use transactions (atomic imports, rollback on error)
- Limit file size (10MB max ~= 100k rows)
- Rate limiting (if needed, django-ratelimit)
- Audit logging (who uploaded, when, what changed)

### Performance Optimization
- Batch database operations (bulk_create, bulk_update)
- Use select_related/prefetch_related for foreign keys
- Chunked processing for large CSVs (1000 rows per chunk)
- Progress updates via database write (not websocket - too complex)
- Index on frequently filtered fields (organization_id, is_active, etc.)

### Testing Strategy
- Admin integration tests: login, navigate, CRUD operations
- CSV import tests: valid files, invalid files, edge cases
- Rollback tests: import then rollback, verify state
- Formset tests: single row, multiple rows, validation errors
- Performance tests: 10k row CSV import timing

## Open Questions (Resolved)

All research questions resolved during planning phase:
✓ CSV library selection: django-import-export
✓ Rollback mechanism: JSON snapshots
✓ Password workflow: Reset link via email
✓ Bulk forms: Django formsets
✓ Nutritional standardization: Per-100g/100ml
✓ Access model: Super-admin cross-org

## References

- Django Admin Documentation: https://docs.djangoproject.com/en/4.2/ref/contrib/admin/
- django-import-export: https://django-import-export.readthedocs.io/
- Django Formsets: https://docs.djangoproject.com/en/4.2/topics/forms/formsets/
- Django Password Reset: https://docs.djangoproject.com/en/4.2/topics/auth/default/#django.contrib.auth.views.PasswordResetView
- PostgreSQL JSONField: https://docs.djangoproject.com/en/4.2/ref/models/fields/#jsonfield

