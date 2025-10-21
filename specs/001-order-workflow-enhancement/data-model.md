# Data Model: Order Workflow Enhancement

**Feature**: 001-order-workflow-enhancement  
**Date**: 2025-10-15  
**Status**: Complete

---

## Overview

This document defines the data model for the order workflow enhancement feature. The model extends the existing `ShoppingListRecipe` and `ShoppingListEntry` models and introduces a new `OrderAttachment` model for document management.

---

## Entity Relationship Diagram

```
┌──────────────────────────────┐
│   Organization               │
│   (existing)                 │
└──────────────────────────────┘
          │ 1
          │
          │ N
┌──────────────────────────────┐
│   Space                      │
│   (existing)                 │
└──────────────────────────────┘
          │ 1
          │
          │ N
┌──────────────────────────────┐       ┌──────────────────────────────┐
│   ShoppingListRecipe         │──N────│   TaxRegion                  │
│   (EXTENDED)                 │   1   │   (existing)                 │
│                              │       └──────────────────────────────┘
│   NEW FIELDS:                │
│   - status                   │       ┌──────────────────────────────┐
│   - submitted_at             │──N────│   User                       │
│   - approved_at              │   1   │   (existing - approved_by)   │
│   - approved_by              │       └──────────────────────────────┘
│   - completed_at             │
│   - cancelled_at             │
│   - rejected_reason          │
│   - subtotal                 │
│   - tax_amount               │
│   - total                    │
│   - tax_region               │
│   - currency                 │
│   - supplier_name            │
│   - supplier_contact         │
│   - supplier_reference       │
│   - expected_delivery_date   │
│   - actual_delivery_date     │
└──────────────────────────────┘
          │ 1
          ├────────────────────────────┐
          │                            │
          │ N                          │ N
┌──────────────────────────────┐ ┌──────────────────────────────┐
│   ShoppingListEntry          │ │   OrderAttachment            │
│   (existing - may extend)    │ │   (NEW MODEL)                │
│                              │ │                              │
│   POTENTIAL NEW FIELDS:      │ │   - file                     │
│   - unit_price               │ │   - attachment_type          │
│   - line_total               │ │   - description              │
│   - tax_rate                 │ │   - uploaded_by              │
└──────────────────────────────┘ │   - uploaded_at              │
          │ N                     │   - file_size                │
          │                       │   - content_type             │
          │ 1                     │   - thumbnail                │
┌──────────────────────────────┐ └──────────────────────────────┘
│   TaxRate                    │           │ N
│   (existing)                 │           │
└──────────────────────────────┘           │ 1
                                   ┌──────────────────────────────┐
                                   │   User                       │
                                   │   (existing - uploaded_by)   │
                                   └──────────────────────────────┘
```

---

## Entity Definitions

### E1: ShoppingListRecipe (Extended)

**Purpose**: Represents an order (shopping list formalized for purchasing) with workflow status and financial tracking.

**Table**: `cookbook_shoppinglistrecipe`

**Existing Fields** (DO NOT MODIFY):
```python
id = models.AutoField(primary_key=True)
name = models.CharField(max_length=32, blank=True, default='')
servings = models.DecimalField(default=1, max_digits=8, decimal_places=4)
recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE, null=True, blank=True)
mealplan = models.ForeignKey(MealPlan, on_delete=models.CASCADE, null=True, blank=True)
created_by = models.ForeignKey(User, on_delete=models.CASCADE)
space = models.ForeignKey(Space, on_delete=models.CASCADE)
```

**New Fields**:

| Field Name | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| `status` | CharField(20) | Choices: draft, submitted, approved, completed, cancelled; Default: draft; Indexed | Current order status in workflow |
| `submitted_at` | DateTimeField | Null, Blank, Indexed | Timestamp when order was submitted for approval |
| `approved_at` | DateTimeField | Null, Blank, Indexed | Timestamp when order was approved |
| `approved_by` | ForeignKey(User) | Null, Blank, SET_NULL, related_name='approved_orders' | User who approved the order |
| `completed_at` | DateTimeField | Null, Blank, Indexed | Timestamp when order was marked as completed |
| `cancelled_at` | DateTimeField | Null, Blank | Timestamp when order was cancelled |
| `rejected_reason` | TextField | Blank | Reason for cancellation/rejection |
| `subtotal` | DecimalField(12,2) | Default: 0.00 | Total cost before tax (gross amount) |
| `tax_amount` | DecimalField(12,2) | Default: 0.00 | Total tax amount |
| `total` | DecimalField(12,2) | Default: 0.00 | Total cost including tax (net amount) |
| `tax_region` | ForeignKey(TaxRegion) | Null, Blank, SET_NULL, related_name='orders' | Tax region for order |
| `currency` | CharField(3) | Default: 'EUR' | Currency code (ISO 4217) |
| `supplier_name` | CharField(255) | Blank | Name of supplier |
| `supplier_contact` | CharField(255) | Blank | Supplier phone/email |
| `supplier_reference` | CharField(100) | Blank | Supplier's PO number |
| `expected_delivery_date` | DateField | Null, Blank | Expected delivery date |
| `actual_delivery_date` | DateField | Null, Blank | Actual delivery date |

**Methods**:

```python
def calculate_totals(self) -> None:
    """
    Recalculate subtotal, tax_amount, and total from entries.
    Uses Decimal arithmetic for currency precision.
    Atomic transaction to ensure data consistency.
    """
    
def can_transition_to(self, new_status: str, user: User) -> Tuple[bool, str]:
    """
    Validate if order can transition to new status.
    Returns (is_valid, message).
    Checks:
    - Valid state transition per workflow rules
    - User has required permissions
    """
    
def submit(self, user: User) -> None:
    """
    Submit order for approval.
    Validates:
    - Order has items
    - Total > 0
    Sets:
    - status = 'submitted'
    - submitted_at = now()
    Raises: ValidationError if invalid
    """
    
def approve(self, user: User) -> None:
    """
    Approve submitted order.
    Requires: cookbook.approve_orders permission
    Validates:
    - status == 'submitted'
    - user is manager/admin
    Sets:
    - status = 'approved'
    - approved_at = now()
    - approved_by = user
    Raises: PermissionDenied if unauthorized
    """
    
def complete(self, user: User) -> None:
    """
    Mark order as completed.
    Validates:
    - status == 'approved'
    Sets:
    - status = 'completed'
    - completed_at = now()
    """
    
def cancel(self, user: User, reason: str = '') -> None:
    """
    Cancel order.
    Validates:
    - status in ['draft', 'submitted', 'approved']
    - user has permission (manager for submitted/approved)
    Sets:
    - status = 'cancelled'
    - cancelled_at = now()
    - rejected_reason = reason
    """
    
def reopen(self, user: User) -> None:
    """
    Reopen cancelled order back to draft.
    Requires: manager/admin permission
    Validates:
    - status == 'cancelled'
    Sets:
    - status = 'draft'
    - cancelled_at = None
    - rejected_reason = ''
    """
    
def log_transition(self, user: User, new_status: str) -> None:
    """
    Log state transition for audit.
    Writes to application log with structured data.
    """
```

**Indexes**:
```python
class Meta:
    indexes = [
        models.Index(fields=['status']),
        models.Index(fields=['submitted_at']),
        models.Index(fields=['approved_at']),
        models.Index(fields=['completed_at']),
        models.Index(fields=['space', 'status']),
        models.Index(fields=['space', 'submitted_at']),
        models.Index(fields=['space', 'completed_at']),
    ]
```

**Validation Rules**:
- `status`: Must be one of defined choices
- `subtotal`, `tax_amount`, `total`: Non-negative
- `currency`: 3-character ISO code
- `supplier_reference`: Max 100 characters
- State transitions: Must follow ALLOWED_TRANSITIONS matrix

**State Transition Matrix**:
```
FROM\TO      draft  submitted  approved  completed  cancelled
draft          -        ✓          ✗         ✗          ✓
submitted      ✗        -          ✓         ✗          ✓
approved       ✗        ✗          -         ✓          ✓
completed      ✗        ✗          ✗         -          ✗
cancelled      ✓        ✗          ✗         ✗          -
```

**Sample Data**:
```python
{
    "id": 42,
    "name": "Weekly Produce Order",
    "status": "approved",
    "submitted_at": "2024-10-14T09:30:00Z",
    "approved_at": "2024-10-14T11:45:00Z",
    "approved_by": {"id": 5, "username": "manager"},
    "subtotal": "1250.00",
    "tax_amount": "237.50",
    "total": "1487.50",
    "currency": "EUR",
    "supplier_name": "Fresh Foods Ltd",
    "supplier_contact": "orders@freshfoods.com",
    "expected_delivery_date": "2024-10-16",
    "tax_region": {"id": 1, "name": "Germany 19%"},
    "space": {"id": 1, "name": "Main Kitchen"}
}
```

---

### E2: OrderAttachment (New Model)

**Purpose**: Stores documents and images attached to orders (receipts, invoices, delivery notes, photos).

**Table**: `cookbook_orderattachment`

**Fields**:

| Field Name | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| `id` | AutoField | Primary Key | Unique attachment ID |
| `order` | ForeignKey(ShoppingListRecipe) | CASCADE, related_name='attachments' | Order this attachment belongs to |
| `file` | FileField | upload_to=order_attachment_upload_path | Uploaded file |
| `attachment_type` | CharField(20) | Choices: invoice, receipt, delivery_note, product_photo, other | Type of attachment |
| `description` | TextField | Blank | Optional description |
| `uploaded_by` | ForeignKey(User) | CASCADE | User who uploaded file |
| `uploaded_at` | DateTimeField | auto_now_add, Indexed | Upload timestamp |
| `file_size` | IntegerField | Default: 0 | File size in bytes |
| `content_type` | CharField(100) | - | MIME type (e.g., image/jpeg) |
| `thumbnail` | ImageField | Null, Blank, upload_to=order_attachment_upload_path | Thumbnail for images |

**Methods**:

```python
def generate_thumbnail(self) -> None:
    """
    Generate thumbnail for image attachments.
    Uses Pillow to create 300x300 thumbnail.
    Only for image/* content types.
    Saves as JPEG with quality 85.
    """
    
def validate_file(self) -> None:
    """
    Validate file type and size.
    Allowed types:
    - Images: image/jpeg, image/png, image/webp (max 10MB)
    - Documents: application/pdf (max 25MB)
    Raises: ValidationError if invalid
    """
    
def get_download_url(self) -> str:
    """
    Get authenticated download URL.
    Returns: URL for download view with permission check
    """
    
def save(self, *args, **kwargs):
    """
    Override save to:
    1. Validate file
    2. Set file_size
    3. Set content_type
    4. Save record
    5. Generate thumbnail if image
    """
```

**Upload Path Function**:
```python
def order_attachment_upload_path(instance, filename):
    """
    Generate upload path: order_attachments/{order_id}/{safe_filename}
    Sanitizes filename to prevent path traversal.
    """
    from django.utils.text import slugify
    import os
    ext = os.path.splitext(filename)[1].lower()
    base = slugify(os.path.splitext(filename)[0])
    safe_filename = f"{base}{ext}"
    return f"order_attachments/{instance.order.id}/{safe_filename}"
```

**Indexes**:
```python
class Meta:
    indexes = [
        models.Index(fields=['order', 'uploaded_at']),
        models.Index(fields=['uploaded_at']),
    ]
    ordering = ['-uploaded_at']
```

**Validation Rules**:
- `file`: Required, not blank
- `attachment_type`: Must be one of defined choices
- `file_size`: Max 10MB for images, 25MB for PDFs
- `content_type`: Must be in allowed list
- File extension must match content_type

**Allowed Content Types**:
```python
ALLOWED_CONTENT_TYPES = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'application/pdf': ['.pdf'],
}
```

**Sample Data**:
```python
{
    "id": 128,
    "order": {"id": 42, "name": "Weekly Produce Order"},
    "file": "/media/order_attachments/42/receipt-2024-10-16.jpg",
    "attachment_type": "receipt",
    "description": "Receipt from Fresh Foods Ltd",
    "uploaded_by": {"id": 3, "username": "john"},
    "uploaded_at": "2024-10-16T14:30:00Z",
    "file_size": 2456789,
    "content_type": "image/jpeg",
    "thumbnail": "/media/order_attachments/42/thumb_receipt-2024-10-16.jpg",
    "download_url": "/ai/v1/order-attachments/128/download/"
}
```

---

### E3: ShoppingListEntry (Extended - if needed)

**Purpose**: Line item in an order with pricing and tax information.

**Table**: `cookbook_shoppinglistentry`

**Existing Fields** (DO NOT MODIFY):
```python
id = models.AutoField(primary_key=True)
food = models.ForeignKey(Food, on_delete=models.CASCADE)
unit = models.ForeignKey(Unit, on_delete=models.SET_NULL, null=True)
ingredient = models.ForeignKey(Ingredient, on_delete=models.CASCADE, null=True)
amount = models.DecimalField(default=0, decimal_places=16, max_digits=32)
order = models.IntegerField(default=0)
checked = models.BooleanField(default=False)
created_by = models.ForeignKey(User, on_delete=models.CASCADE)
created_at = models.DateTimeField(auto_now_add=True)
updated_at = models.DateTimeField(auto_now=True)
completed_at = models.DateTimeField(null=True, blank=True)
delay_until = models.DateTimeField(null=True, blank=True)
space = models.ForeignKey(Space, on_delete=models.CASCADE)
```

**Potential New Fields** (Check if already exist):

| Field Name | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| `unit_price` | DecimalField(10,2) | Null, Blank, Default: 0.00 | Price per unit |
| `line_total` | DecimalField(12,2) | Default: 0.00 | Calculated: amount × unit_price |
| `tax_rate` | ForeignKey(TaxRate) | Null, Blank, SET_NULL, related_name='order_entries' | Tax rate for this item |

**Methods**:

```python
def calculate_line_total(self) -> Decimal:
    """
    Calculate line total: amount × unit_price
    Returns: Decimal with 2 decimal places
    """
    
def calculate_tax(self) -> Decimal:
    """
    Calculate tax for this line item.
    Uses tax_rate if set, else falls back to order's tax_region.
    Returns: Decimal with 2 decimal places
    """
    
def save(self, *args, **kwargs):
    """
    Override save to auto-calculate line_total.
    Triggers order.calculate_totals() via signal.
    """
```

**Note**: Before implementing, check if `ShoppingListEntry` already has pricing fields. The existing model may already support pricing from a previous feature.

---

## Relationships Summary

```
Organization (1) ──< (N) Space (1) ──< (N) ShoppingListRecipe
ShoppingListRecipe (1) ──< (N) ShoppingListEntry
ShoppingListRecipe (1) ──< (N) OrderAttachment
ShoppingListRecipe (N) ──> (1) TaxRegion [nullable]
ShoppingListRecipe (N) ──> (1) User (approved_by) [nullable]
ShoppingListEntry (N) ──> (1) TaxRate [nullable]
OrderAttachment (N) ──> (1) User (uploaded_by)
```

**Cascade Behavior**:
- Delete Order → Cascade delete Attachments (CASCADE)
- Delete Order → Cascade delete Entries (CASCADE)
- Delete TaxRegion → Set order.tax_region = NULL (SET_NULL)
- Delete User (approver) → Set order.approved_by = NULL (SET_NULL)
- Delete User (uploader) → Cascade delete Attachment (CASCADE)

---

## Database Migration Strategy

### Migration 1: Extend ShoppingListRecipe
```python
# File: zintli/cookbook/migrations/0XXX_order_workflow_fields.py

operations = [
    # Add workflow status fields
    migrations.AddField(
        model_name='shoppinglistrecipe',
        name='status',
        field=models.CharField(
            max_length=20,
            choices=[...],
            default='draft',
            db_index=True
        ),
    ),
    # Add timestamp fields
    migrations.AddField(
        model_name='shoppinglistrecipe',
        name='submitted_at',
        field=models.DateTimeField(null=True, blank=True),
    ),
    # Add financial fields
    migrations.AddField(
        model_name='shoppinglistrecipe',
        name='subtotal',
        field=models.DecimalField(
            max_digits=12,
            decimal_places=2,
            default=Decimal('0.00')
        ),
    ),
    # Add supplier fields
    # Add indexes
    migrations.AddIndex(
        model_name='shoppinglistrecipe',
        index=models.Index(fields=['status']),
    ),
]
```

### Migration 2: Create OrderAttachment Model
```python
# File: zintli/cookbook/migrations/0XXX_order_attachment_model.py

operations = [
    migrations.CreateModel(
        name='OrderAttachment',
        fields=[
            ('id', models.AutoField(auto_created=True, primary_key=True)),
            ('file', models.FileField(upload_to=...)),
            ('attachment_type', models.CharField(max_length=20, choices=[...])),
            # ... all fields ...
        ],
    ),
    migrations.AddIndex(
        model_name='orderattachment',
        index=models.Index(fields=['order', 'uploaded_at']),
    ),
]
```

### Migration 3: Extend ShoppingListEntry (if needed)
```python
# File: zintli/cookbook/migrations/0XXX_order_entry_pricing.py

operations = [
    # Check if fields already exist first
    migrations.AddField(
        model_name='shoppinglistentry',
        name='unit_price',
        field=models.DecimalField(
            max_digits=10,
            decimal_places=2,
            null=True,
            blank=True
        ),
    ),
    # ... other fields ...
]
```

**Migration Order**:
1. Extend ShoppingListRecipe (no dependencies)
2. Create OrderAttachment (depends on #1)
3. Extend ShoppingListEntry (optional, check if needed)

---

## Data Validation Rules

### Order Validation
- **Status**: Must follow state transition matrix
- **Financial**: subtotal ≥ 0, tax_amount ≥ 0, total = subtotal + tax_amount
- **Dates**: submitted_at < approved_at < completed_at (if set)
- **Supplier**: supplier_name required for status ≠ draft
- **Items**: Must have ≥ 1 entry to submit

### Attachment Validation
- **File Type**: Must be in ALLOWED_CONTENT_TYPES
- **File Size**: 
  - Images: ≤ 10MB
  - PDFs: ≤ 25MB
- **Filename**: Alphanumeric + hyphens/underscores only
- **Order**: Must exist and user must have access

### Entry Validation
- **Amount**: Must be > 0
- **Unit Price**: If set, must be ≥ 0
- **Tax Rate**: If set, must be active and belong to same organization

---

## Performance Considerations

### Indexing Strategy
- **High cardinality**: status, submitted_at, approved_at (frequent filters)
- **Composite**: (space, status) for organization-filtered queries
- **Foreign keys**: Auto-indexed by Django

### Query Optimization
- **Select Related**: Always fetch tax_region, approved_by with order
- **Prefetch Related**: Fetch entries and attachments separately
- **Aggregations**: Use database for sum/count operations

### Caching Strategy
- **Report Data**: Cache for 5 minutes (Redis)
- **Thumbnails**: Serve with long-lived cache headers (1 year)
- **Order Lists**: Use pagination, no full list caching

---

## Security Considerations

### Access Control
- **Order Access**: User must belong to same organization/space
- **Approval Permission**: Requires `cookbook.approve_orders`
- **File Access**: Served via authenticated view, not direct URL
- **File Upload**: Size and type validation server-side

### Data Protection
- **Soft Delete**: Consider adding is_active flag for audit
- **Timestamps**: Immutable once set (use F() expressions)
- **Financial Data**: Use Decimal, never Float
- **File Storage**: Outside web root, no directory listing

---

## Sample Queries

### Get Order with Related Data
```python
order = ShoppingListRecipe.objects.select_related(
    'tax_region', 'approved_by', 'space__organization'
).prefetch_related(
    'entries__food', 'entries__unit', 'entries__tax_rate',
    'attachments__uploaded_by'
).get(id=42)
```

### Orders Pending Approval
```python
pending = ShoppingListRecipe.objects.filter(
    status='submitted',
    space__organization=user.organization
).select_related('created_by').order_by('-submitted_at')
```

### Monthly Order Report
```python
from django.db.models import Sum, Count
from django.db.models.functions import TruncMonth

report = ShoppingListRecipe.objects.filter(
    submitted_at__gte=start_date,
    submitted_at__lt=end_date,
    space__organization=org
).aggregate(
    order_count=Count('id'),
    total_gross=Sum('subtotal'),
    total_tax=Sum('tax_amount'),
    total_net=Sum('total'),
)
```

---

**Data Model Status**: ✅ COMPLETE  
**Entities Defined**: 3 (ShoppingListRecipe extended, OrderAttachment new, ShoppingListEntry optional)  
**Ready for Contracts**: YES  
**Date Completed**: 2025-10-15



