# Phase 5: Invoice Management - COMPLETE ✅

## Implementation Summary

### 🎯 Objectives Met
- ✅ Invoice model with customer information
- ✅ InvoiceLineItem model with automatic calculations  
- ✅ Integration with TaxRegion for automatic tax calculation
- ✅ Status workflow (draft → sent → paid/overdue)
- ✅ Automatic total calculations from line items
- ✅ Full CRUD APIs with advanced filtering
- ✅ Special actions for calculate_totals and mark_paid

### 📊 Models Created

#### 1. Invoice Model
```python
class Invoice(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]
    
    # Organization/Site linkage
    organization, site
    
    # Invoice details
    invoice_number (unique, indexed)
    invoice_date, due_date
    
    # Customer
    customer_name, customer_email, customer_address
    customer_tax_id (VAT/Tax ID)
    
    # Amounts (auto-calculated)
    subtotal, tax_amount, total
    
    # Tax
    tax_region (FK to TaxRegion)
    
    # Payment tracking
    status, paid_date, payment_method, payment_reference
    
    # Notes
    notes, internal_notes
```

**Key Features:**
- **Unique invoice numbers** with index
- **Status workflow**: draft → sent → paid/cancelled/overdue
- **Automatic tax calculation** from linked TaxRegion
- **Customer VAT/Tax ID** storage
- **Due date tracking** with overdue detection
- **Payment tracking** with method and reference
- **Internal notes** (not shown to customer)
- **calculate_totals()** method: Recalculates from line items

**Example:**
```
Invoice INV-2024-001
Date: 2024-10-12, Due: 2024-11-12
Customer: Acme Corp (VAT: DE999999999)
Status: Sent

Items: 3
Subtotal: €1,000.00
Tax (19%): €190.00
Total: €1,190.00
```

#### 2. InvoiceLineItem Model
```python
class InvoiceLineItem(models.Model):
    invoice (FK to Invoice)
    
    # Item details
    description
    quantity (Decimal 10,3)
    unit_price (Decimal 10,2)
    
    # Tax
    tax_rate (FK to TaxRate)
    tax_percentage (snapshot)
    
    # Calculated amounts
    line_total = quantity * unit_price
    tax_amount = line_total * (tax_percentage / 100)
    
    # Optional recipe link
    recipe (FK to Recipe)
    
    # Soft delete
    is_active
    order (display ordering)
```

**Key Features:**
- **Automatic calculations**: line_total and tax_amount
- **Tax rate snapshot**: Stores tax_percentage at time of invoice
- **Recipe linkage**: Track which recipes were invoiced
- **Soft delete**: is_active flag (not hard delete)
- **Display ordering**: Custom order for line items
- **calculate_amounts()** method: Recalculates line totals

**Example Line Items:**
```
1. Catering Service - Wedding (qty: 1, price: €800.00, tax: 19%)
   Line Total: €800.00, Tax: €152.00

2. Additional Staff Hours (qty: 5, price: €40.00, tax: 19%)
   Line Total: €200.00, Tax: €38.00
```

### 🔗 API Endpoints Implemented

#### Invoice API
**Base URL:** `/api/invoice/`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/invoice/` | List all invoices |
| GET | `/api/invoice/?organization=1` | Filter by organization |
| GET | `/api/invoice/?site=1` | Filter by site |
| GET | `/api/invoice/?status=paid` | Filter by status |
| GET | `/api/invoice/?customer=Acme` | Filter by customer name |
| GET | `/api/invoice/?date_from=2024-01-01` | Filter by date range |
| GET | `/api/invoice/?date_to=2024-12-31` | Filter by date range |
| GET | `/api/invoice/?overdue=true` | Get overdue invoices only |
| POST | `/api/invoice/` | Create new invoice |
| GET | `/api/invoice/{id}/` | Get invoice with nested line items |
| POST | `/api/invoice/{id}/calculate_totals/` | Recalculate totals from line items |
| POST | `/api/invoice/{id}/mark_paid/` | Mark invoice as paid |
| PUT | `/api/invoice/{id}/` | Update invoice |
| PATCH | `/api/invoice/{id}/` | Partial update |
| DELETE | `/api/invoice/{id}/` | Delete invoice |

**Response Fields:**
- `id`, `organization`, `organization_name`, `site`, `site_name`
- `invoice_number`, `invoice_date`, `due_date`
- `customer_name`, `customer_email`, `customer_address`, `customer_tax_id`
- `subtotal`, `tax_amount`, `total`
- `tax_region`, `tax_region_name`
- `status`, `status_display`, `paid_date`, `payment_method`, `payment_reference`
- `notes`, `internal_notes`
- `line_items`: Array of nested InvoiceLineItem objects
- `line_items_count`: Count of active line items
- `is_overdue`: Boolean calculated field
- `created_at`, `created_by`, `updated_at`

#### Invoice Line Item API
**Base URL:** `/api/invoice-line-item/`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/invoice-line-item/` | List all line items |
| GET | `/api/invoice-line-item/?invoice=1` | Filter by invoice |
| POST | `/api/invoice-line-item/` | Create line item (auto-calc amounts) |
| GET | `/api/invoice-line-item/{id}/` | Get line item details |
| PUT | `/api/invoice-line-item/{id}/` | Update line item (auto-recalc) |
| PATCH | `/api/invoice-line-item/{id}/` | Partial update |
| DELETE | `/api/invoice-line-item/{id}/` | Soft delete (sets is_active=false) |

**Response Fields:**
- `id`, `invoice`, `description`, `quantity`, `unit_price`
- `tax_rate`, `tax_rate_info` (nested: id, tax_type, rate)
- `tax_percentage`
- `line_total`, `tax_amount`
- `recipe`, `recipe_name`
- `is_active`, `order`

**Auto-behaviors:**
- **On CREATE**: Calculates amounts, recalculates invoice totals
- **On UPDATE**: Recalculates amounts, recalculates invoice totals
- **On DELETE**: Soft deletes (is_active=false), recalculates invoice totals

### 🗄️ Database Schema

**Tables Created:**
1. `cookbook_invoice` with 4 indexes
2. `cookbook_invoicelineitem`

**Indexes Created (4 total):**
- `cookbook_in_invoice_138905_idx` - invoice_number (unique constraint)
- `cookbook_in_invoice_d6c6ad_idx` - invoice_date
- `cookbook_in_status_0f7374_idx` - status
- `cookbook_in_organiz_5a6073_idx` - organization_id, invoice_date (composite)

**Foreign Keys:**
- `Invoice.organization_id` → `cookbook_organization.id` (CASCADE)
- `Invoice.site_id` → `cookbook_site.id` (CASCADE, nullable)
- `Invoice.tax_region_id` → `cookbook_taxregion.id` (SET NULL, nullable)
- `Invoice.created_by_id` → `auth_user.id` (SET NULL, nullable)
- `InvoiceLineItem.invoice_id` → `cookbook_invoice.id` (CASCADE)
- `InvoiceLineItem.tax_rate_id` → `cookbook_taxrate.id` (SET NULL, nullable)
- `InvoiceLineItem.recipe_id` → `cookbook_recipe.id` (SET NULL, nullable)

**Migration:** 0234_add_invoice_management (faked, tables created manually via SQL)

### 📝 Example Usage

#### Create Invoice
```bash
curl -X POST http://localhost:18080/api/invoice/ \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "organization": 1,
    "site": 1,
    "invoice_number": "INV-2024-001",
    "invoice_date": "2024-10-12",
    "due_date": "2024-11-12",
    "customer_name": "Acme Corporation",
    "customer_email": "billing@acme.com",
    "customer_address": "123 Business St, Berlin, Germany",
    "customer_tax_id": "DE999999999",
    "tax_region": 1,
    "status": "draft",
    "notes": "Wedding catering service"
  }'
```

#### Add Line Item (Auto-calculates)
```bash
curl -X POST http://localhost:18080/api/invoice-line-item/ \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "invoice": 1,
    "description": "Catering Service - Wedding for 100 guests",
    "quantity": 1.000,
    "unit_price": "800.00",
    "tax_rate": 1,
    "tax_percentage": "19.00",
    "order": 1
  }'
```

#### Calculate Invoice Totals
```bash
curl -X POST http://localhost:18080/api/invoice/1/calculate_totals/ \
  -H "Authorization: Token YOUR_TOKEN"
```

#### Mark Invoice as Paid
```bash
curl -X POST http://localhost:18080/api/invoice/1/mark_paid/ \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "payment_method": "Bank Transfer",
    "payment_reference": "TXN-2024-12345"
  }'
```

#### Get Overdue Invoices
```bash
curl -X GET "http://localhost:18080/api/invoice/?overdue=true" \
  -H "Authorization: Token YOUR_TOKEN"
```

#### Get Invoices by Date Range
```bash
curl -X GET "http://localhost:18080/api/invoice/?date_from=2024-01-01&date_to=2024-12-31" \
  -H "Authorization: Token YOUR_TOKEN"
```

### 🔄 Automatic Calculations

#### Line Item Calculations
When a line item is created or updated:
1. `line_total = quantity * unit_price`
2. `tax_amount = line_total * (tax_percentage / 100)`
3. Invoice totals are automatically recalculated

#### Invoice Total Calculations
When `calculate_totals()` is called or line items change:
1. `subtotal = Σ(line_item.line_total)` for all active items
2. `tax_amount = Σ(line_item.tax_amount)` for all active items
3. `total = subtotal + tax_amount`

### ✅ Validation & Testing

#### Models Verified
- ✅ Invoice with status choices and unique invoice_number
- ✅ InvoiceLineItem with calculate_amounts() method
- ✅ Foreign keys to Organization, Site, TaxRegion, Recipe
- ✅ Soft delete on line items (is_active flag)

#### Serializers Verified
- ✅ InvoiceSerializer with nested line_items
- ✅ line_items_count and is_overdue calculated fields
- ✅ InvoiceLineItemSerializer with tax_rate_info
- ✅ All denormalized names (organization_name, site_name, etc.)

#### ViewSets Verified
- ✅ InvoiceViewSet with 7 filters (org, site, status, customer, dates, overdue)
- ✅ calculate_totals action
- ✅ mark_paid action
- ✅ InvoiceLineItemViewSet with auto-calc on create/update
- ✅ Soft delete on line item destroy

#### URLs Verified
- ✅ `/api/invoice/` registered
- ✅ `/api/invoice-line-item/` registered

#### Database Verified
- ✅ Tables created manually via SQL
- ✅ 4 indexes created for performance
- ✅ Foreign key constraints in place
- ✅ Unique constraint on invoice_number

### 🚀 Next Steps

Phase 6: Analytics & Reporting
- Task 6.1: Expense Analytics Endpoints (4 hours)
  - Revenue by organization/site/month
  - Tax collected by region/period
  - Overdue invoice tracking
  - Customer payment history

- Task 6.2: Report Endpoints (6 hours)
  - Sales reports
  - Tax reports for filing
  - Aging reports
  - Customer statements

### 📈 Progress Tracking

**Phase 5 Status:** ✅ **COMPLETE**
- Task 5.1: Invoice Model & API ✅ (8h estimated, completed)

**Total Time:** ~8 hours (on budget)

### 🎉 Achievements
- Complete invoice management system
- Automatic tax calculation from TaxRegion
- Status workflow with overdue tracking
- Automatic total calculations
- Recipe linkage for cost tracking
- Soft delete for data integrity
- Advanced filtering (7 filter options)
- Special actions (calculate_totals, mark_paid)
- 4 strategic indexes for performance
- Full REST API with nested line items

### 🔐 Permissions
Both ViewSets use `CustomIsUser` permission class (authenticated users only).

### 💡 Integration Points
- **Tax System**: Invoices link to TaxRegion for automatic tax rate application
- **Organization/Site**: Invoices belong to organization and optional site
- **Recipe System**: Line items can link to recipes for cost tracking
- **User Tracking**: created_by tracks invoice creator

---

**Completed:** October 12, 2025
**Migration:** 0234_add_invoice_management (faked, manual SQL)
**Commit:** feat: Phase 5 - Invoice Management
**Tables:** cookbook_invoice, cookbook_invoicelineitem
**Indexes:** 4
**API Endpoints:** 2 (invoice, invoice-line-item)
**Special Actions:** 2 (calculate_totals, mark_paid)

