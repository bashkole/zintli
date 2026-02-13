# Ingredient Pool & Location-Based Pricing Implementation

## Overview
This implementation adds support for a global ingredient pool with location-specific allocation and pricing. This enables multiple sites within an organization to share ingredients while maintaining independent pricing.

## Database Changes

### New Tables

#### 1. `location_products`
Links products to specific locations within an organization.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| location_id | VARCHAR(36) | FK to locations.id |
| product_id | UUID | FK to products.id |
| organization_id | UUID | FK to organizations.id |
| added_by | UUID | FK to users.id |
| added_at | TIMESTAMPTZ | When product was added to location |
| is_active | BOOLEAN | Soft delete flag |
| notes | TEXT | Optional notes |

**Constraints:**
- UNIQUE(location_id, product_id)
- Foreign keys with CASCADE delete

#### 2. `supplier_product_pricings`
Location-specific pricing with full history tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| supplier_id | UUID | FK to suppliers.id |
| product_id | UUID | FK to products.id |
| location_id | VARCHAR(36) | FK to locations.id (NULL for global) |
| price | NUMERIC(10,4) | Total price |
| unit | VARCHAR(50) | Unit of measure |
| quantity | INTEGER | Quantity in unit |
| unit_price | NUMERIC(10,4) | Price per unit |
| effective_from | TIMESTAMPTZ | When pricing becomes effective |
| effective_until | TIMESTAMPTZ | When pricing expires (NULL = current) |
| is_active | BOOLEAN | Soft delete flag |
| source_type | VARCHAR(20) | MANUAL, ORDER, CONTRACT, PROMO |
| order_id | UUID | FK to orders.id (if source is ORDER) |
| created_by | UUID | FK to users.id |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| notes | TEXT | Optional notes |

**Features:**
- Auto-expires previous pricing on new insert (via trigger)
- View `current_location_pricing` for easy access to active prices

### Modified Tables

#### `product_barcodes` (Future Enhancement)
Will have UNIQUE constraint added on `barcode` column after deduplication.

## API Endpoints

### Ingredient Pool Endpoints

#### GET `/api/v1/ingredients/pool/lookup`
Lookup product by barcode before creating new ingredient.

**Query Parameters:**
- `barcode` (required): Barcode to search

**Response:**
```json
{
  "found": true,
  "product": {
    "id": "...",
    "name": "Flour",
    "category": "Baking",
    "base_unit": "kg",
    "description": "...",
    "is_global": true
  },
  "barcode": {
    "format": "EAN_13",
    "type": "PRIMARY"
  },
  "message": "Barcode already used by 'Flour'. You can allocate this product to your location."
}
```

#### GET `/api/v1/ingredients/pool/available`
List global ingredients available for allocation to a location.

**Query Parameters:**
- `organization_id` (required): Organization filter
- `location_id` (required): Location to check
- `category` (optional): Filter by category
- `search` (optional): Search name/description
- `skip`, `limit`: Pagination

### Location Product Allocation Endpoints

#### POST `/api/v1/ingredients/locations/{location_id}/allocate`
Allocate an existing product to a location.

**Request Body:**
```json
{
  "location_id": "loc-uuid",
  "product_id": "prod-uuid",
  "organization_id": "org-uuid",
  "is_active": true,
  "notes": "Added for bakery section"
}
```

#### GET `/api/v1/ingredients/locations/{location_id}/products`
List all products allocated to a specific location.

**Query Parameters:**
- `category`, `is_active`, `search`: Filters
- `skip`, `limit`: Pagination

#### DELETE `/api/v1/ingredients/locations/{location_id}/products/{product_id}`
Remove product from location (soft delete).

### Pricing Endpoints

#### GET `/api/v1/ingredients/locations/{location_id}/products/{product_id}/pricing`
Get current pricing for a product at a location.

**Query Parameters:**
- `supplier_id` (optional): Filter by supplier

#### POST `/api/v1/ingredients/locations/{location_id}/products/{product_id}/pricing`
Set manual pricing for a product.

**Request Body:**
```json
{
  "supplier_id": "sup-uuid",
  "product_id": "prod-uuid",
  "location_id": "loc-uuid",
  "price": "50.00",
  "unit": "kg",
  "quantity": 1,
  "unit_price": "50.00",
  "notes": "Promotional pricing"
}
```

#### GET `/api/v1/ingredients/locations/{location_id}/products/{product_id}/pricing/history`
Get pricing history for a product.

### Enhanced Product Creation

#### POST `/api/v1/ingredients`
Now validates barcode uniqueness globally.

**Error Response (409 Conflict):**
```json
{
  "detail": "Barcode '123456789' is already used by product 'Flour'"
}
```

## Access Control

### Location Access Rules

1. **Super Admins**: Access to all locations
2. **Organization Admins**: Access to all locations within their organizations
3. **Standard Users**: Access only to assigned locations

### Permission Matrix

| Feature | Standard User | Location Manager | Org Admin | Super Admin |
|---------|--------------|------------------|-----------|-------------|
| View assigned location ingredients | ✓ | ✓ | ✓ | ✓ |
| Add ingredients to location | ✓ | ✓ | ✓ | ✓ |
| Update pricing | ✗ | ✓ | ✓ | ✓ |
| View other locations | ✗ | ✗ | ✓ | ✓ |
| Manage global pool | ✗ | ✗ | ✗ | ✓ |

## Business Rules

### Barcode Uniqueness
- Barcodes are globally unique across all organizations
- Error message: "Barcode '{barcode}' is already used by product '{product_name}'"
- Users must allocate existing products instead of creating duplicates

### Location Curated Lists
- Locations start with empty ingredient lists
- Admins add ingredients from global pool
- Ingredients can be removed (soft delete) without affecting other locations

### Pricing Cascade
1. **Default**: Pull from `products` base cost
2. **Override**: Location-specific pricing takes precedence
3. **History**: All price changes tracked with effective dates
4. **Auto-expiry**: Previous pricing automatically expired when new pricing added

### Order Integration
- When order is submitted, pricing automatically recorded
- Source type set to "ORDER"
- Links to order_id for audit trail

## Frontend Implementation Guide

### Mobile App Changes

#### Ingredient Creation Flow
```
1. Barcode Scanner Screen
   ├─ Scan or manually enter barcode
   ├─ Call GET /ingredients/pool/lookup?barcode={code}
   └─ Decision:
       ├─ Found: Show product details with "Add to Location" button
       └─ Not Found: Show create ingredient form

2. Product Details (if found)
   ├─ Display: Name, Category, Unit, Description
   ├─ Button: "Add to My Location"
   └─ Button: "View Full Details"

3. Location Selection
   ├─ Show user's accessible locations
   ├─ POST /ingredients/locations/{id}/allocate
   └─ Success: Show confirmation, return to list
```

#### Location-Based Ingredient List
- Default view: Only show ingredients for user's assigned location(s)
- Filter: By category, supplier, price range
- Search: By name, barcode, supplier SKU
- Actions:
  - View product details + pricing history
  - Update price (if permissions allow)
  - Remove from location (soft delete)

#### Admin User Views
- **Site Switcher**: Dropdown to switch between accessible locations
- **Cross-Site View**: See ingredients across all assigned sites
- **Bulk Actions**: Add ingredients to multiple locations

### Web Admin Interface Changes

#### Organization Admin Dashboard

**Global Ingredient Pool Management**
```
┌─────────────────────────────────────────────────────────┐
│ Global Ingredient Pool                                   │
├─────────────────────────────────────────────────────────┤
│ [Search Bar] [Category Filter] [Add New Ingredient]     │
│                                                         │
│ Table: Name | Category | Barcode | Created | Actions    │
│ Actions: Edit | View Allocations | Lock/Unlock          │
└─────────────────────────────────────────────────────────┘
```

**Location Ingredient Allocation**
```
┌─────────────────────────────────────────────────────────┐
│ Location: [Dropdown Selector]                           │
├─────────────────────────────────────────────────────────┤
│ Current Ingredients (X items)                           │
│ [Add from Pool] [Import CSV]                            │
│                                                         │
│ Table: Name | Supplier | Current Price | Last Updated   │
│        [Edit Price] [View History] [Remove]             │
└─────────────────────────────────────────────────────────┘
```

**Pricing Management**
```
┌─────────────────────────────────────────────────────────┐
│ Location: [Dropdown] | Product: [Search]                │
├─────────────────────────────────────────────────────────┤
│ Current Price: $XX.XX (effective from: YYYY-MM-DD)      │
│ [Update Price] [View Full History]                      │
│                                                         │
│ Pricing History Table:                                  │
│ Date       | Price  | Source     | Set By               │
│ 2024-01-15 | $10.00 | ORDER #123 | John Doe            │
│ 2024-01-10 | $11.50 | MANUAL     | Jane Smith          │
└─────────────────────────────────────────────────────────┘
```

## Migration Steps

### 1. Run Database Migration
```bash
psql $DATABASE_URL -f backend/migrations/004_ingredient_location_pricing.sql
```

### 2. Deduplicate Barcodes (if needed)
Before adding UNIQUE constraint on `product_barcodes.barcode`:
- Identify duplicate barcodes
- Merge or rename duplicate products
- Deactivate duplicate barcode records

### 3. Populate Location Products
Backfill `location_products` from existing order line items:
- Distinct products ordered per location
- Mark all as active

### 4. Migrate Existing Pricing
Copy existing `supplier_products` to new pricing table:
- Set effective_from to creation date
- Set source_type to 'MANUAL'

## Files Created/Modified

### New Files
- `backend/migrations/004_ingredient_location_pricing.sql`
- `backend/app/models/location_product.py`
- `backend/app/models/supplier_product_pricing.py`
- `backend/app/schemas/location_product.py`
- `backend/app/schemas/supplier_product_pricing.py`

### Modified Files
- `backend/app/models/__init__.py` - Added new models
- `backend/app/models/location.py` - Added relationships
- `backend/app/models/product.py` - Added relationships
- `backend/app/models/supplier.py` - Added relationships
- `backend/app/models/order_model.py` - Added pricing_records relationship
- `backend/app/api/v1/ingredients.py` - Added pool and pricing endpoints
- `backend/app/services/permission_service.py` - Added location access check

## Next Steps

### 1. Frontend Implementation
- Create mobile app screens for barcode lookup and allocation
- Build web admin interface for pool management
- Add pricing management UI

### 2. Testing
- Unit tests for new models and services
- Integration tests for API endpoints
- End-to-end tests for allocation flow

### 3. Documentation
- API documentation updates
- User guide for ingredient pool workflow
- Admin guide for pricing management

### 4. Deployment
- Run migration in staging
- Test with sample data
- Deploy to production
- Train admin users