# Data Model: Django Admin Management Interface

**Date**: December 5, 2025  
**Feature**: 001-django-admin-management  
**Purpose**: Define database schema additions and modifications for the Django admin management interface

## Overview

This feature primarily **extends existing models with admin interfaces** rather than creating new domain models. The only new model is `CSVUploadLog` for tracking bulk imports and enabling rollback functionality.

**Existing Models** (no schema changes, only admin registration):
- `Organization` - already exists, needs admin registration
- `User` - Django's built-in, needs admin re-enablement
- `Group` - Django's built-in, needs admin re-enablement
- `Food` - already exists, needs CSV import capability
- `Ingredient` - already exists, needs CSV import capability
- `Unit` - already exists, used for conversions
- `UnitConversion` - already exists, used for nutritional normalization
- `NutritionInformation` - already exists, needs per-100g logic
- `Space` - already exists, multi-tenancy scope
- `UserSpace` - already exists, links users to spaces

**New Models**:
- `CSVUploadLog` - tracks CSV uploads with rollback snapshots

## Entity Definitions

### CSVUploadLog (New Model)

**Purpose**: Audit log and rollback mechanism for CSV bulk imports of products and ingredients.

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | UUID | Primary Key | Unique identifier |
| `upload_type` | CharField(50) | NOT NULL, Choices: ['product', 'ingredient'] | Type of data imported |
| `file_name` | CharField(255) | NOT NULL | Original filename |
| `file_size` | IntegerField | NOT NULL | Size in bytes |
| `uploaded_by` | ForeignKey(User) | NOT NULL, CASCADE | Admin who performed upload |
| `organization` | ForeignKey(Organization) | NOT NULL, CASCADE | Target organization |
| `status` | CharField(20) | NOT NULL, Choices: ['pending', 'processing', 'completed', 'failed', 'rolled_back'] | Import status |
| `total_rows` | IntegerField | Default: 0 | Total rows in CSV |
| `successful_rows` | IntegerField | Default: 0 | Rows imported successfully |
| `failed_rows` | IntegerField | Default: 0 | Rows with validation errors |
| `warning_rows` | IntegerField | Default: 0 | Rows skipped (duplicates) |
| `error_log` | JSONField | Nullable | Detailed error messages per row |
| `rollback_snapshot` | JSONField | Nullable | Snapshot of original data for rollback |
| `rolled_back_at` | DateTimeField | Nullable | When rollback was performed |
| `created_at` | DateTimeField | auto_now_add | Upload timestamp |
| `updated_at` | DateTimeField | auto_now | Last status update |

**Relationships**:
- `uploaded_by` → `User` (many-to-one): Who performed the upload
- `organization` → `Organization` (many-to-one): Which organization owns the data

**Indexes**:
```python
class Meta:
    indexes = [
        models.Index(fields=['organization', 'upload_type']),
        models.Index(fields=['uploaded_by', 'created_at']),
        models.Index(fields=['status']),
        models.Index(fields=['created_at']),  # For 24-hour cleanup
    ]
    ordering = ['-created_at']
```

**Validation Rules**:
- `file_size` must be > 0 and < 10MB (10,485,760 bytes)
- `total_rows` must be ≥ successful_rows + failed_rows + warning_rows
- `status` transitions: pending → processing → completed/failed → rolled_back
- `rollback_snapshot` can only be null if status is 'failed' or 'pending'
- `rolled_back_at` can only be set if status is 'rolled_back'

**State Transitions**:
```
pending → processing (upload starts)
processing → completed (all rows processed, some may have errors)
processing → failed (critical error, no rows saved)
completed → rolled_back (admin triggers rollback within 24h)
```

**Rollback Snapshot Structure**:
```json
{
  "created": [123, 456, 789],  // IDs of newly created records
  "updated": {
    "101": {"name": "Old Name", "price": "10.50", ...},  // Original values
    "102": {"name": "Another Old", "category": "Produce", ...}
  },
  "deleted": {
    "201": {"name": "Deleted Item", "is_active": true, ...}  // Full record
  }
}
```

**Error Log Structure**:
```json
[
  {"row": 5, "field": "price", "error": "Invalid decimal format", "value": "abc"},
  {"row": 12, "field": "category", "error": "Category does not exist", "value": "XYZ"},
  {"row": 20, "field": "name", "error": "Name exceeds max length", "value": "..."}
]
```

**Cleanup Logic**:
- Daily cron job (Django management command) deletes logs older than 24 hours
- Exception: Keep failed imports for 30 days for debugging
- Exception: Keep rolled_back logs for 7 days for audit trail

---

### Organization (Extend Admin Only - No Schema Changes)

**Existing Schema**:
```python
class Organization(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
```

**Admin Enhancements**:
- List display: name, is_active, created_at, user_count (computed)
- List filter: is_active, created_at
- Search: name, description
- Actions: bulk activate/deactivate
- Inline: Show related spaces, users (read-only counts)

**No migrations needed** - only admin.py registration.

---

### User (Extend Admin Only - Re-enable Creation)

**Existing Schema**: Django's `auth.User` model (standard Django)

**Current Issue**: `CustomUserAdmin.has_add_permission()` returns `False` (line 26-27 in admin.py)

**Admin Changes**:
- Remove `has_add_permission()` override (enable user creation)
- Add custom `save_model()` to trigger password reset email
- Add inline for `UserSpace` (show organization assignments)
- List display: username, email, first_name, last_name, is_active, organization (via UserSpace)
- List filter: is_active, is_staff, groups, organization
- Search: username, email, first_name, last_name

**Password Reset Integration**:
```python
def save_model(self, request, obj, form, change):
    if not change:  # New user
        obj.set_unusable_password()  # No password initially
        super().save_model(request, obj, form, change)
        send_password_reset_email(obj)  # Trigger reset link
    else:
        super().save_model(request, obj, form, change)
```

**No migrations needed** - only admin.py modifications.

---

### Group (Re-enable Admin - No Schema Changes)

**Existing Schema**: Django's `auth.Group` model (standard Django)

**Current Issue**: Unregistered from admin (line 33 in admin.py)

**Admin Changes**:
- Re-register with standard `GroupAdmin`
- Show users assigned to each group
- Permission selection grouped by app and model
- List display: name, user_count (computed)

**No migrations needed** - only remove `admin.site.unregister(Group)` line.

---

### Food (Extend Admin with CSV Import - No Schema Changes)

**Existing Schema**:
```python
class Food(MP_Node, PermissionModelMixin):
    name = models.CharField(max_length=128)
    description = models.TextField(blank=True)
    recipe = models.ForeignKey('Recipe', null=True, blank=True)
    # ... other fields
    space = models.ForeignKey(Space, on_delete=models.CASCADE)
```

**CSV Import Resource**:
```python
class FoodResource(resources.ModelResource):
    class Meta:
        model = Food
        fields = ['name', 'description', 'category', 'preferred_unit', 'space']
        import_id_fields = ['name', 'space']  # Duplicate detection
        skip_unchanged = True
```

**CSV Columns**:
- `name` (required): Product name
- `category` (optional): Food category
- `preferred_unit` (optional): Default unit (must exist in Unit model)
- `description` (optional): Product description

**Nutritional Data Columns** (optional):
- `nutrition_amount` (required if nutrition columns present): Amount for nutrition values
- `nutrition_unit` (required if nutrition columns present): Unit for amount
- `calories`: Calories per nutrition_amount
- `protein`: Protein in grams per nutrition_amount
- `carbs`: Carbohydrates in grams per nutrition_amount
- `fat`: Fat in grams per nutrition_amount
- `fiber`: Fiber in grams per nutrition_amount (optional)
- `sodium`: Sodium in milligrams per nutrition_amount (optional)

**Validation Rules**:
- `name` must be unique per organization (Space)
- `preferred_unit` must exist in Unit model or be blank
- `category` validated against predefined list
- Nutritional values must be non-negative
- If any nutrition column provided, `nutrition_amount` and `nutrition_unit` required

**No schema changes** - CSV import uses existing fields.

---

### Ingredient (Extend Admin with CSV Import - No Schema Changes)

**Existing Schema**:
```python
class Ingredient(models.Model):
    food = models.ForeignKey(Food, on_delete=models.CASCADE, null=True)
    unit = models.ForeignKey(Unit, on_delete=models.SET_NULL, null=True)
    amount = models.DecimalField(default=0, decimal_places=16, max_digits=32)
    note = models.CharField(max_length=256, null=True, blank=True)
    space = models.ForeignKey(Space, on_delete=models.CASCADE)
```

**CSV Import Resource**:
```python
class IngredientResource(resources.ModelResource):
    food_name = fields.Field(attribute='food', column_name='food_name')
    
    class Meta:
        model = Ingredient
        fields = ['food_name', 'amount', 'unit', 'note', 'space']
        import_id_fields = ['food_name', 'space']
```

**CSV Columns**:
- `food_name` (required): Name of food item (must exist or will be created)
- `amount` (required): Quantity
- `unit` (required): Unit name (must exist in Unit model)
- `note` (optional): Additional notes

**Validation Rules**:
- `food_name` must reference existing Food or create new one
- `unit` must exist in Unit model
- `amount` must be > 0
- Duplicate (food_name, space) handled per update_existing flag

**No schema changes** - CSV import uses existing fields.

---

### NutritionInformation (Extend with Per-100g Logic - No Schema Changes)

**Existing Schema**:
```python
class NutritionInformation(models.Model):
    fats = models.DecimalField(default=0, decimal_places=16, max_digits=32)
    carbohydrates = models.DecimalField(default=0, decimal_places=16, max_digits=32)
    proteins = models.DecimalField(default=0, decimal_places=16, max_digits=32)
    calories = models.DecimalField(default=0, decimal_places=16, max_digits=32)
    source = models.CharField(max_length=512, default="", null=True, blank=True)
    space = models.ForeignKey(Space, on_delete=models.CASCADE)
```

**Enhancement**: Add helper methods for per-100g normalization

```python
# Add to model (no migration needed - just methods)
class NutritionInformation(models.Model):
    # ... existing fields ...
    
    @classmethod
    def normalize_to_per_100g(cls, value, amount, unit, food):
        """Convert nutritional value to per-100g standard"""
        try:
            conversion = UnitConversion.objects.get(
                food=food,
                base_unit=unit,
                space=food.space
            )
            grams_per_unit = conversion.converted_amount
            total_grams = amount * grams_per_unit
            if total_grams == 0:
                return 0
            return (value / total_grams) * 100
        except UnitConversion.DoesNotExist:
            # Assume already in grams
            return (value / amount) * 100 if amount > 0 else 0
```

**Admin Display**:
- Show values with "per 100g" label
- Allow CSV import with normalization
- Validate non-negative values

**No schema changes** - values are already stored as decimals, just add normalization logic.

---

## Database Migration Plan

### Migration 1: Add CSVUploadLog Model

**File**: `.archive/zintli/cookbook/migrations/0XXX_add_csvuploadlog.py`

**Operations**:
```python
migrations.CreateModel(
    name='CSVUploadLog',
    fields=[
        ('id', models.UUIDField(default=uuid.uuid4, primary_key=True)),
        ('upload_type', models.CharField(max_length=50, choices=[...])),
        ('file_name', models.CharField(max_length=255)),
        ('file_size', models.IntegerField()),
        ('uploaded_by', models.ForeignKey('auth.User', on_delete=models.CASCADE)),
        ('organization', models.ForeignKey('Organization', on_delete=models.CASCADE)),
        ('status', models.CharField(max_length=20, choices=[...])),
        ('total_rows', models.IntegerField(default=0)),
        ('successful_rows', models.IntegerField(default=0)),
        ('failed_rows', models.IntegerField(default=0)),
        ('warning_rows', models.IntegerField(default=0)),
        ('error_log', models.JSONField(null=True, blank=True)),
        ('rollback_snapshot', models.JSONField(null=True, blank=True)),
        ('rolled_back_at', models.DateTimeField(null=True, blank=True)),
        ('created_at', models.DateTimeField(auto_now_add=True)),
        ('updated_at', models.DateTimeField(auto_now=True)),
    ],
),
migrations.AddIndex(
    model_name='csvuploadlog',
    index=models.Index(fields=['organization', 'upload_type']),
),
# ... other indexes ...
```

**Rollback**: `python manage.py migrate cookbook 0XXX` (previous migration number)

**Data Migration**: None needed (new table, no existing data)

---

## Constraints and Indexes

### CSVUploadLog
- **Primary Key**: `id` (UUID)
- **Foreign Keys**: 
  - `uploaded_by` → `auth_user.id` (ON DELETE CASCADE)
  - `organization` → `cookbook_organization.id` (ON DELETE CASCADE)
- **Indexes**:
  - `idx_csvuploadlog_org_type` on (organization_id, upload_type)
  - `idx_csvuploadlog_user_date` on (uploaded_by_id, created_at DESC)
  - `idx_csvuploadlog_status` on (status)
  - `idx_csvuploadlog_created` on (created_at DESC)
- **Check Constraints**:
  - `file_size > 0 AND file_size <= 10485760` (10MB limit)
  - `total_rows >= 0`
  - `successful_rows >= 0 AND successful_rows <= total_rows`
  - `failed_rows >= 0 AND failed_rows <= total_rows`
  - `warning_rows >= 0 AND warning_rows <= total_rows`

### Organization (Existing)
- **Unique Constraint**: `name` (enforce in admin validation)
- **Indexes**: Already exist on `name`, `is_active`

### User (Existing)
- **Unique Constraint**: `email` (Django standard)
- **Indexes**: Django defaults

### Food (Existing)
- **Unique Constraint**: Add in admin validation: (`name`, `space`)
- **Indexes**: Already exist

---

## Performance Considerations

### CSV Import Batch Size
- Process CSV in chunks of 1000 rows
- Use `bulk_create()` for new records (10-20x faster than individual saves)
- Use `bulk_update()` for existing records (when update_existing enabled)

### Rollback Snapshot Storage
- Compress JSON if snapshot > 1MB (use zlib)
- Index on `created_at` for efficient cleanup query
- Partition table if logs exceed 1M rows (future optimization)

### Admin List Views
- Paginate at 100 items
- Use `select_related('organization', 'uploaded_by')` for CSV upload list
- Use `prefetch_related('users')` for organization list (for user count)

### Query Optimization
```python
# Good: Efficient query with joins
CSVUploadLog.objects.select_related('organization', 'uploaded_by').filter(
    created_at__gte=timezone.now() - timedelta(hours=24)
)

# Bad: N+1 queries
for log in CSVUploadLog.objects.all():
    print(log.organization.name)  # Each iteration hits DB
```

---

## Testing Data Model

### Unit Tests
- CSVUploadLog model validation (constraints, state transitions)
- Rollback snapshot serialization/deserialization
- NutritionInformation per-100g normalization logic

### Integration Tests
- Create CSVUploadLog, trigger rollback, verify data restored
- Import CSV with nutritional data, verify per-100g storage
- Test duplicate detection (name + space uniqueness)

### Performance Tests
- Import 10,000 row CSV, measure time (<2 minutes target)
- Rollback 10,000 records, measure time (<30 seconds target)
- Query CSV upload history, measure time (<100ms target)

---

## Future Enhancements (Out of Scope)

- Incremental CSV imports (import only changed rows since last upload)
- Scheduled CSV imports (cron-based, from S3 or FTP)
- Real-time progress tracking (websockets, not polling)
- Multi-file upload (batch import multiple CSVs)
- CSV template download (pre-populated with organization products)
- Partial rollback (undo specific rows, not entire import)

