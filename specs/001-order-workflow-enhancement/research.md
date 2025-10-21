# Research: Order Workflow Enhancement

**Feature**: 001-order-workflow-enhancement  
**Date**: 2025-10-15  
**Status**: Complete

---

## Research Summary

This document consolidates technical research for implementing the order workflow enhancement feature. All unknowns from Technical Context have been resolved and implementation approaches have been validated.

---

## R1: Django File Upload Best Practices

### Decision
Use Django's `FileField` with custom upload_to function and Pillow for image processing.

### Rationale
- **FileField** provides built-in file handling, validation, and storage
- **Pillow** is already a Django dependency, no new library needed
- Custom `upload_to` enables organized storage by order ID
- Django storage backends allow future migration to S3 if needed

### Implementation Approach

**Model Definition**:
```python
def order_attachment_upload_path(instance, filename):
    """Generate upload path: media/order_attachments/{order_id}/{filename}"""
    from django.utils.text import slugify
    import os
    ext = os.path.splitext(filename)[1]
    safe_filename = f"{slugify(os.path.splitext(filename)[0])}{ext}"
    return f"order_attachments/{instance.order.id}/{safe_filename}"

class OrderAttachment(models.Model):
    file = models.FileField(upload_to=order_attachment_upload_path)
    thumbnail = models.ImageField(upload_to=order_attachment_upload_path, null=True)
```

**File Validation**:
```python
from django.core.exceptions import ValidationError
from django.core.files.images import get_image_dimensions

def validate_file_size(file):
    limit_mb = 10 if file.content_type.startswith('image/') else 25
    if file.size > limit_mb * 1024 * 1024:
        raise ValidationError(f'File too large. Max size: {limit_mb}MB')

def validate_file_type(file):
    allowed = {
        'image/jpeg', 'image/png', 'image/webp',  # Images
        'application/pdf'  # Documents
    }
    if file.content_type not in allowed:
        raise ValidationError(f'Unsupported file type: {file.content_type}')
```

**Thumbnail Generation**:
```python
from PIL import Image
from io import BytesIO
from django.core.files.base import ContentFile

def generate_thumbnail(self):
    if not self.content_type.startswith('image/'):
        return
    
    image = Image.open(self.file)
    image.thumbnail((300, 300), Image.Resampling.LANCZOS)
    
    thumb_io = BytesIO()
    image.save(thumb_io, format='JPEG', quality=85)
    thumb_io.seek(0)
    
    thumb_filename = f"thumb_{self.file.name.split('/')[-1]}"
    self.thumbnail.save(thumb_filename, ContentFile(thumb_io.read()), save=False)
```

### Security Considerations
- Validate file type via MIME type AND file extension
- Sanitize filenames to prevent path traversal
- Store files outside web root, serve via authenticated view
- Future: Integrate ClamAV for malware scanning

### Alternatives Considered
- **django-storages with S3**: Deferred to Phase 2, local storage sufficient initially
- **django-cleanup**: Auto-delete files when records deleted, adds complexity
- **Easy Thumbnails**: Full-featured but overkill, Pillow direct is simpler

---

## R2: Expo Image Picker & File System

### Decision
Use `expo-image-picker` for photo capture and `expo-file-system` for file management with upload queue.

### Rationale
- **expo-image-picker**: Native camera/gallery access, built-in compression
- **expo-file-system**: Reliable file operations and multipart upload
- Both are Expo-managed, no additional native linking required
- Supports iOS and Android uniformly

### Implementation Approach

**Image Picker Configuration**:
```typescript
import * as ImagePicker from 'expo-image-picker';

const pickImage = async () => {
  // Request permissions
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permission required', 'Camera access is needed');
    return;
  }
  
  // Launch camera or picker
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.8,  // Compress to 80%
    exif: false,   // Strip metadata
  });
  
  if (!result.canceled) {
    return result.assets[0];
  }
};
```

**File Upload**:
```typescript
import * as FileSystem from 'expo-file-system';

const uploadAttachment = async (orderId: number, file: any) => {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.fileName || 'attachment.jpg',
    type: file.type || 'image/jpeg',
  } as any);
  formData.append('attachment_type', 'product_photo');
  
  const response = await FileSystem.uploadAsync(
    `${API_BASE}/ai/v1/shopping-list-recipe/${orderId}/attachments/`,
    file.uri,
    {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }
  );
  
  return JSON.parse(response.body);
};
```

**Upload Queue for Offline**:
```typescript
// Queue uploads when offline, process when online
const uploadQueue = new AsyncStorage('upload_queue');

const queueUpload = async (orderId, file) => {
  await uploadQueue.setItem(Date.now().toString(), {
    orderId,
    fileUri: file.uri,
    timestamp: new Date().toISOString(),
  });
};

// Process queue when network available
NetInfo.addEventListener(state => {
  if (state.isConnected) {
    processUploadQueue();
  }
});
```

### Alternatives Considered
- **react-native-image-picker**: Lower-level, requires more config
- **expo-document-picker**: For PDFs, but deferred to Phase 2
- **Custom upload with fetch**: No progress tracking, FileSystem is better

---

## R3: Django Signal-Based Calculations

### Decision
Use `post_save` signal on `ShoppingListEntry` to trigger order total recalculation with transaction safety.

### Rationale
- Automatic recalculation when items added/changed
- Centralized calculation logic
- Transaction-safe with `@transaction.atomic`
- Can be disabled if needed (e.g., bulk imports)

### Implementation Approach

**Signal Handler**:
```python
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.db import transaction

@receiver([post_save, post_delete], sender=ShoppingListEntry)
def recalculate_order_totals(sender, instance, **kwargs):
    """Auto-recalculate order totals when entries change"""
    order = instance.shopping_list_recipe
    if order:
        transaction.on_commit(lambda: order.calculate_totals())
```

**Calculation Method**:
```python
from django.db import transaction
from decimal import Decimal

class ShoppingListRecipe(models.Model):
    # ... fields ...
    
    @transaction.atomic
    def calculate_totals(self):
        """Recalculate subtotal, tax, and total from entries"""
        entries = self.entries.all()
        
        subtotal = Decimal('0.00')
        tax_amount = Decimal('0.00')
        
        for entry in entries:
            if entry.unit_price:
                line_total = entry.amount * entry.unit_price
                subtotal += line_total
                
                # Calculate tax if tax_rate linked
                if entry.tax_rate:
                    tax_amount += line_total * (entry.tax_rate.percentage / 100)
        
        self.subtotal = subtotal
        self.tax_amount = tax_amount
        self.total = subtotal + tax_amount
        self.save(update_fields=['subtotal', 'tax_amount', 'total'])
```

**Decimal Precision**:
- Use `Decimal` type, never float for currency
- Round to 2 decimal places: `quantize(Decimal('0.01'))`
- All calculations in Decimal arithmetic

### Transaction Safety
```python
from django.db import transaction

@transaction.atomic
def submit_order(order_id):
    order = ShoppingListRecipe.objects.select_for_update().get(id=order_id)
    order.status = 'submitted'
    order.submitted_at = timezone.now()
    order.calculate_totals()  # Ensure latest totals
    order.save()
```

### Alternatives Considered
- **Celery async tasks**: Overkill for simple calculation, adds latency
- **Manual API calls**: Easy to forget, signal is more reliable
- **Database triggers**: Less maintainable, harder to test

---

## R4: Django QuerySet Aggregations

### Decision
Use Django ORM aggregations with database indexes and Redis caching for report queries.

### Rationale
- Django's `aggregate()` and `annotate()` translate to efficient SQL
- Database does heavy lifting (GROUP BY, SUM, AVG)
- Indexes on date fields enable fast range queries
- Redis cache (5 min TTL) reduces database load

### Implementation Approach

**Report Query**:
```python
from django.db.models import Sum, Avg, Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

class OrderReportView(APIView):
    def get(self, request):
        period_start = request.query_params.get('period_start')
        period_end = request.query_params.get('period_end')
        
        # Base queryset with filters
        orders = ShoppingListRecipe.objects.filter(
            submitted_at__gte=period_start,
            submitted_at__lt=period_end,
            space=request.space,
        )
        
        # Aggregate summary
        summary = orders.aggregate(
            order_count=Count('id'),
            total_gross=Sum('subtotal'),
            total_tax=Sum('tax_amount'),
            total_net=Sum('total'),
            average_order_value=Avg('total'),
        )
        
        # Group by status
        by_status = orders.values('status').annotate(
            count=Count('id')
        ).order_by('status')
        
        # Group by supplier
        by_supplier = orders.values('supplier_name').annotate(
            order_count=Count('id'),
            total=Sum('total'),
        ).order_by('-total')[:10]  # Top 10
        
        # Group by month
        by_month = orders.annotate(
            month=TruncMonth('submitted_at')
        ).values('month').annotate(
            order_count=Count('id'),
            total=Sum('total'),
        ).order_by('month')
        
        return Response({
            'summary': summary,
            'by_status': by_status,
            'by_supplier': by_supplier,
            'by_month': by_month,
        })
```

**Database Indexes**:
```python
class ShoppingListRecipe(models.Model):
    # ... fields ...
    
    class Meta:
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['submitted_at']),
            models.Index(fields=['approved_at']),
            models.Index(fields=['completed_at']),
            models.Index(fields=['space', 'status']),
            models.Index(fields=['space', 'submitted_at']),
        ]
```

**Caching Strategy**:
```python
from django.core.cache import cache
import hashlib
import json

def get_cached_report(params):
    # Generate cache key from query params
    cache_key = f"order_report:{hashlib.md5(json.dumps(params, sort_keys=True).encode()).hexdigest()}"
    
    # Check cache
    cached = cache.get(cache_key)
    if cached:
        return cached
    
    # Generate report
    report_data = generate_report(params)
    
    # Cache for 5 minutes
    cache.set(cache_key, report_data, timeout=300)
    return report_data
```

### Performance Targets
- < 500ms for 1000 orders with indexes
- < 2s for 10,000 orders
- Cache hit ratio > 70% for repeated queries

### Alternatives Considered
- **Raw SQL**: More complex, less maintainable, ORM is sufficient
- **Pandas DataFrame**: Client-side processing, too slow for large datasets
- **Materialized views**: Overkill, refresh complexity

---

## R5: State Machine Patterns in Django

### Decision
Use method-based state transitions with explicit permission checks and audit logging.

### Rationale
- Clear, readable state transition methods
- Built-in permission validation
- Easy to add hooks (notifications, logging)
- No external state machine library needed

### Implementation Approach

**State Transition Methods**:
```python
from django.core.exceptions import PermissionDenied, ValidationError
from django.utils import timezone

class ShoppingListRecipe(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('approved', 'Approved'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    
    # Transition validation
    ALLOWED_TRANSITIONS = {
        'draft': ['submitted', 'cancelled'],
        'submitted': ['approved', 'cancelled'],
        'approved': ['completed', 'cancelled'],
        'completed': [],
        'cancelled': ['draft'],  # Reopen
    }
    
    def can_transition_to(self, new_status, user):
        """Check if transition is valid and user has permission"""
        if new_status not in self.ALLOWED_TRANSITIONS.get(self.status, []):
            return False, f"Cannot transition from {self.status} to {new_status}"
        
        # Permission checks
        if new_status in ['approved', 'cancelled'] and self.status == 'submitted':
            if not user.has_perm('cookbook.approve_orders'):
                return False, "Only managers can approve/cancel orders"
        
        return True, "OK"
    
    @transaction.atomic
    def submit(self, user):
        """Submit order for approval"""
        can, msg = self.can_transition_to('submitted', user)
        if not can:
            raise ValidationError(msg)
        
        if not self.entries.exists():
            raise ValidationError("Cannot submit order with no items")
        
        self.calculate_totals()
        if self.total == 0:
            raise ValidationError("Cannot submit order with zero total")
        
        self.status = 'submitted'
        self.submitted_at = timezone.now()
        self.save()
        
        # Audit log
        self.log_transition(user, 'submitted')
        
        # Future: Send notification to approvers
        # self.notify_approvers()
    
    @transaction.atomic
    def approve(self, user):
        """Approve submitted order"""
        can, msg = self.can_transition_to('approved', user)
        if not can:
            raise PermissionDenied(msg)
        
        self.status = 'approved'
        self.approved_at = timezone.now()
        self.approved_by = user
        self.save()
        
        self.log_transition(user, 'approved')
        # Future: Notify submitter
    
    def log_transition(self, user, new_status):
        """Log state transition for audit"""
        import logging
        logger = logging.getLogger('order_workflow')
        logger.info(
            f"Order {self.id} transitioned to {new_status} by {user.username}",
            extra={
                'order_id': self.id,
                'old_status': self.status,
                'new_status': new_status,
                'user_id': user.id,
            }
        )
```

**API Action Endpoints**:
```python
from rest_framework.decorators import action
from rest_framework.response import Response

class ShoppingListRecipeViewSet(viewsets.ModelViewSet):
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        order = self.get_object()
        try:
            order.submit(request.user)
            serializer = self.get_serializer(order)
            return Response(serializer.data)
        except (ValidationError, PermissionDenied) as e:
            return Response({'error': str(e)}, status=400)
    
    @action(detail=True, methods=['post'], permission_classes=[IsManager])
    def approve(self, request, pk=None):
        order = self.get_object()
        try:
            order.approve(request.user)
            serializer = self.get_serializer(order)
            return Response(serializer.data)
        except PermissionDenied as e:
            return Response({'error': str(e)}, status=403)
```

### Alternatives Considered
- **django-fsm**: Full state machine library, adds dependency
- **django-viewflow**: Workflow engine, too complex
- **Manual status field updates**: No validation, error-prone

---

## R6: Existing Tax Integration

### Decision
Reuse existing `TaxRegion` and `TaxRate` models, mirror `Invoice.calculate_totals()` pattern for orders.

### Rationale
- Consistent tax calculation across orders and invoices
- Leverages existing tax configuration
- No need to duplicate tax logic
- Enables future order → invoice conversion

### Existing Architecture Review

**TaxRegion Model** (zintli/cookbook/models.py:223-260):
```python
class TaxRegion(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    default_tax_rate = models.ForeignKey(TaxRate, on_delete=models.SET_NULL, null=True)
```

**TaxRate Model** (zintli/cookbook/models.py:365-421):
```python
class TaxRate(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    rate = models.DecimalField(max_digits=5, decimal_places=2)  # 19.00 for 19%
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    effective_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
```

**Invoice Calculation Pattern** (zintli/cookbook/models.py:477-483):
```python
class Invoice(models.Model):
    def calculate_totals(self):
        """Recalculate subtotal, tax, and total from line items"""
        items = self.line_items.filter(is_active=True)
        self.subtotal = sum(item.line_total for item in items)
        self.tax_amount = sum(item.tax_amount for item in items)
        self.total = self.subtotal + self.tax_amount
        self.save()
```

### Integration Approach

**Link Order to TaxRegion**:
```python
class ShoppingListRecipe(models.Model):
    tax_region = models.ForeignKey(
        TaxRegion, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='orders'
    )
    
    def get_default_tax_region(self):
        """Get organization's default tax region"""
        return self.space.organization.tax_regions.filter(
            is_default=True
        ).first()
```

**Link Entry to TaxRate**:
```python
class ShoppingListEntry(models.Model):
    tax_rate = models.ForeignKey(
        TaxRate,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='order_entries'
    )
    
    def calculate_tax(self):
        """Calculate tax for this line item"""
        if not self.unit_price or not self.tax_rate:
            return Decimal('0.00')
        
        line_total = self.amount * self.unit_price
        return line_total * (self.tax_rate.rate / 100)
```

**Calculation with Tax**:
```python
def calculate_totals(self):
    """Calculate order totals with tax"""
    entries = self.entries.select_related('tax_rate').all()
    
    subtotal = Decimal('0.00')
    tax_amount = Decimal('0.00')
    
    for entry in entries:
        if entry.unit_price:
            line_subtotal = entry.amount * entry.unit_price
            subtotal += line_subtotal
            
            # Apply tax rate if available
            if entry.tax_rate and entry.tax_rate.is_active:
                tax_amount += line_subtotal * (entry.tax_rate.rate / 100)
            # Fall back to order's tax region default rate
            elif self.tax_region and self.tax_region.default_tax_rate:
                tax_amount += line_subtotal * (self.tax_region.default_tax_rate.rate / 100)
    
    self.subtotal = subtotal.quantize(Decimal('0.01'))
    self.tax_amount = tax_amount.quantize(Decimal('0.01'))
    self.total = (subtotal + tax_amount).quantize(Decimal('0.01'))
    self.save(update_fields=['subtotal', 'tax_amount', 'total'])
```

### Future: Order → Invoice Conversion (Phase 3)
```python
def convert_to_invoice(self):
    """Convert approved order to invoice (future feature)"""
    from cookbook.models import Invoice, InvoiceLineItem
    
    invoice = Invoice.objects.create(
        organization=self.space.organization,
        invoice_number=f"INV-{self.id}",
        invoice_date=timezone.now().date(),
        customer_name=self.supplier_name,
        tax_region=self.tax_region,
        subtotal=self.subtotal,
        tax_amount=self.tax_amount,
        total=self.total,
    )
    
    for entry in self.entries.all():
        InvoiceLineItem.objects.create(
            invoice=invoice,
            description=f"{entry.food.name} x {entry.amount} {entry.unit.name}",
            quantity=entry.amount,
            unit_price=entry.unit_price,
            tax_rate=entry.tax_rate,
            tax_percentage=entry.tax_rate.rate if entry.tax_rate else 0,
        )
    
    invoice.calculate_totals()
    return invoice
```

---

## Implementation Patterns Library

### Pattern 1: Multipart File Upload (Django)
```python
from rest_framework.parsers import MultiPartParser

class AttachmentUploadView(APIView):
    parser_classes = [MultiPartParser]
    
    def post(self, request, order_id):
        file_obj = request.FILES.get('file')
        attachment = OrderAttachment.objects.create(
            order_id=order_id,
            file=file_obj,
            uploaded_by=request.user,
            file_size=file_obj.size,
            content_type=file_obj.content_type,
        )
        attachment.generate_thumbnail()
        return Response(AttachmentSerializer(attachment).data)
```

### Pattern 2: Secure File Download (Django)
```python
from django.http import FileResponse
from django.core.exceptions import PermissionDenied

def download_attachment(request, attachment_id):
    attachment = OrderAttachment.objects.get(id=attachment_id)
    
    # Permission check: User must have access to order's organization
    if attachment.order.space.organization != request.user.organization:
        raise PermissionDenied
    
    file_handle = attachment.file.open('rb')
    response = FileResponse(file_handle, content_type=attachment.content_type)
    response['Content-Disposition'] = f'attachment; filename="{attachment.file.name.split("/")[-1]}"'
    return response
```

### Pattern 3: React Native Upload with Progress
```typescript
const uploadWithProgress = async (orderId: number, file: any, onProgress: (progress: number) => void) => {
  const uploadTask = FileSystem.createUploadTask(
    `${API_BASE}/ai/v1/shopping-list-recipe/${orderId}/attachments/`,
    file.uri,
    {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    },
    (data) => {
      const progress = data.totalBytesSent / data.totalBytesExpectedToSend;
      onProgress(progress);
    }
  );
  
  const result = await uploadTask.uploadAsync();
  return JSON.parse(result.body);
};
```

---

## Security Guidelines

### File Upload Security
1. **Validate MIME type** - Check `content_type` header
2. **Validate file extension** - Check actual file extension
3. **Limit file size** - Enforce max size client and server side
4. **Sanitize filename** - Remove special characters, path traversal attempts
5. **Store outside web root** - Use Django's MEDIA_ROOT, serve via view
6. **Require authentication** - No anonymous file access
7. **Check permissions** - Verify user has access to order's organization
8. **Scan for malware** - Integrate ClamAV in production (Phase 2)

### Permission Checks
- **Submit**: Any user can submit their own order
- **Approve**: Requires `cookbook.approve_orders` permission (Manager/Admin)
- **Cancel submitted**: Requires `cookbook.approve_orders` permission
- **Complete**: Any user in organization
- **View attachments**: Must have access to order's organization
- **Upload attachments**: Must have access to order
- **Delete attachments**: Only uploader or admin

---

## Performance Strategies

### Database Optimization
- **Indexes**: Add indexes on status, submitted_at, approved_at, completed_at
- **Select Related**: Use `select_related('tax_region', 'approved_by')` to reduce queries
- **Prefetch Related**: Use `prefetch_related('entries__tax_rate')` for collections
- **Aggregations**: Push calculations to database with `aggregate()` and `annotate()`
- **Pagination**: Use `PageNumberPagination` for large order lists

### Caching Strategy
- **Report Caching**: Cache report results for 5 minutes (Redis)
- **Cache Key**: Hash query parameters for unique keys
- **Cache Invalidation**: Clear cache on order status changes
- **Thumbnail Caching**: Generate once, cache forever (immutable)

### Mobile Optimization
- **Image Compression**: Use quality=0.8 in ImagePicker
- **Lazy Loading**: Load attachments only when order detail viewed
- **Optimistic Updates**: Update UI before API confirms
- **Background Upload**: Queue uploads, process in background

---

## Decision Matrix

| Decision Point | Options Considered | Selected | Rationale |
|---------------|-------------------|----------|-----------|
| File Storage | Local, S3, Django Storages | Local | Simplest for MVP, migrate to S3 later |
| Thumbnail Gen | Pillow, Easy Thumbnails | Pillow direct | No extra dependency, sufficient control |
| State Machine | django-fsm, Manual methods | Manual methods | No dependency, clear and simple |
| Mobile Upload | Fetch, FileSystem | FileSystem | Progress tracking, better reliability |
| Calculation Trigger | Manual API, Signals | Signals | Automatic, no chance to forget |
| Report Caching | None, Redis, DB | Redis | Fast, TTL support, common infrastructure |
| Image Format | JPEG only, Multi-format | JPEG, PNG, WEBP | User flexibility, modern formats |

---

## Remaining Considerations

### Phase 2 Enhancements
- Migrate file storage to S3 for scalability
- Add malware scanning with ClamAV
- Implement email notifications for status changes
- Add PDF document support via expo-document-picker
- Implement OCR for receipt data extraction

### Phase 3 Features
- Direct order → invoice conversion
- Multi-level approval workflows
- Budget limits and warnings
- Advanced analytics dashboard

---

**Research Status**: ✅ COMPLETE  
**All Unknowns Resolved**: YES  
**Ready for Phase 1**: YES  
**Date Completed**: 2025-10-15



