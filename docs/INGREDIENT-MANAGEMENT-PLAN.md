# Ingredient Management System - Implementation Plan

## Executive Summary

This document outlines the complete implementation plan for fixing and enhancing the ingredient management system in the Zintli mobile application. The plan addresses critical data loading issues, barcode scanning problems, cost display inconsistencies, and tax integration gaps.

**Status**: In Progress
**Priority**: Critical
**Estimated Effort**: 2-3 weeks
**Last Updated**: 2025-10-14

---

## Table of Contents

1. [Current State Analysis](#current-state-analysis)
2. [User Stories](#user-stories)
3. [API Contracts](#api-contracts)
4. [Implementation Tasks](#implementation-tasks)
5. [Test Scenarios](#test-scenarios)
6. [Success Criteria](#success-criteria)

---

## Current State Analysis

### System Architecture

```
┌─────────────────────────────────────────────────┐
│         Zintli Mobile App (React Native)        │
├─────────────────────────────────────────────────┤
│  Components:                                     │
│  - create-ingredient.tsx                         │
│  - edit-ingredient.tsx                           │
│  - ingredients.tsx (list)                        │
│  - barcode-scanner.tsx                           │
│                                                  │
│  Services:                                       │
│  - backend-api.ts (transformation layer)         │
│  - Ingredient interface (nested structure)       │
└──────────────┬──────────────────────────────────┘
               │ HTTP REST API
┌──────────────▼──────────────────────────────────┐
│          Django Backend (zintli/)               │
├─────────────────────────────────────────────────┤
│  Models:                                         │
│  - Food (ingredients with barcode, cost, tax)   │
│  - Unit (measurement units)                      │
│  - SupplierAccount (supplier relationships)      │
│  - TaxRegion, TaxRate (tax management)          │
│  - SupermarketCategory                           │
│                                                  │
│  Serializers:                                    │
│  - FoodSerializer (with nested units)            │
│  - UnitSerializer                                │
│  - SupplierAccountSerializer                     │
└─────────────────────────────────────────────────┘
```

### Data Model Mismatch

**Mobile App Expects (Nested Structure):**
```typescript
interface Ingredient {
  id?: number;
  name: string;
  category: string;
  preferred_unit: string;
  barcode?: string;
  conversion?: {
    base_quantity: number;
    base_unit: string;
    equivalent_quantity: number;
    equivalent_unit: string;
  };
  supplier?: {
    id?: number;
    name: string;
    pack_size: number;
    pack_unit: string;
    cost_per_pack: number;
    unit_cost: number;
  };
  tax_type: 'high' | 'low' | 'none';
  nutritional_values?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  };
  variants?: ProductVariant[];
}
```

**Django Returns (Flat Structure):**
```python
{
  "id": 123,
  "name": "Fresh Basil",
  "category": "Vegetables",
  "preferred_unit": {"id": 1, "name": "bunch", ...},  # Nested Unit object
  "barcode": "1234567890",
  "pack_size": "12.00",
  "pack_unit": {"id": 2, "name": "g", ...},  # Nested Unit object
  "cost_per_pack": "4.50",
  "unit_cost": "0.3750",
  "tax_type": "low",
  "nutritional_info": {"calories": 23, "protein": 3.2, ...},
  "unit_equivalency": {"base_quantity": 1, ...},
  "package_variants": [...]
}
```

### Issues Identified

#### Critical Issues
1. **Data Loading Failure** - Edit screen doesn't load existing ingredient data
2. **Barcode Scanning Loop** - Scanner redirects to ingredient list instead of returning
3. **Missing UI Fields** - Pack size and cost inputs not visible
4. **Type Mismatch** - Unit objects vs strings causing transformation errors

#### High Priority Issues
5. **Tax Integration** - Tax rates not linked to supplier locations
6. **Supplier Management** - No API endpoint for loading suppliers
7. **Unit Management** - No create/lookup for units by name
8. **Cost Calculation** - Unit cost not auto-calculated on pack changes

#### Medium Priority Issues
9. **Variant Management** - Variants save but UI incomplete
10. **Nutritional Data** - Limited validation and formatting
11. **Error Handling** - Silent failures in transformation layer
12. **Cache Management** - No caching strategy for units/suppliers

---

## User Stories

### Epic: Ingredient Management

**As a** restaurant manager  
**I want to** create and manage ingredients with complete supplier and cost information  
**So that** I can accurately track costs and generate shopping lists

---

### Story 1: Create Ingredient with Supplier Information

**Priority**: Critical  
**Estimate**: 8 points

**As a** kitchen manager  
**I want to** create a new ingredient with supplier pack size and cost  
**So that** the system can calculate accurate unit costs for recipes

**Acceptance Criteria:**
- [ ] I can select a supplier from my active supplier accounts
- [ ] I can enter the pack size (e.g., "12 units" or "2.5 kg")
- [ ] I can enter the cost per pack in my local currency
- [ ] The system automatically calculates and displays the unit cost
- [ ] The unit cost is stored in the database with 4 decimal precision
- [ ] I can see the calculated unit cost before saving

**Technical Notes:**
- Requires supplier API endpoint to load active accounts
- Need Unit dropdown or autocomplete
- Real-time calculation on pack size/cost change
- Validation: pack size > 0, cost >= 0

**Dependencies:**
- Supplier Account API endpoint
- Unit management API
- Transformation layer update

---

### Story 2: Edit Ingredient and Load Existing Data

**Priority**: Critical  
**Estimate**: 5 points

**As a** kitchen manager  
**I want to** edit an existing ingredient and see all its current values  
**So that** I can update information without losing existing data

**Acceptance Criteria:**
- [ ] When I open an ingredient to edit, all fields are pre-populated
- [ ] Category, preferred unit, and barcode are displayed correctly
- [ ] Pack size and cost from supplier are shown
- [ ] Nutritional values are loaded if they exist
- [ ] Variants are displayed in the variants list
- [ ] I can modify any field and save changes

**Technical Notes:**
- Fix transformation layer to handle nested Unit objects
- Ensure all fields map correctly from Django to mobile format
- Add comprehensive error handling for missing data

**Dependencies:**
- Completed transformation layer
- Backend migration applied

---

### Story 3: Scan Barcode for Ingredient

**Priority**: High  
**Estimate**: 3 points

**As a** kitchen staff member  
**I want to** scan a product barcode to quickly fill in the barcode field  
**So that** I don't have to manually type long barcode numbers

**Acceptance Criteria:**
- [ ] I can tap the "Scan" button next to the barcode field
- [ ] The camera opens with barcode scanning interface
- [ ] After scanning, I see a confirmation dialog with the scanned barcode
- [ ] When I confirm, the barcode field is filled with the scanned value
- [ ] I remain on the same ingredient (create/edit) screen
- [ ] The ingredient ID is preserved when editing

**Technical Notes:**
- Fix route parameter handling (use useLocalSearchParams)
- Preserve ingredient ID when navigating to/from scanner
- Clear scanned barcode param after use to prevent re-triggering

**Dependencies:**
- None (isolated fix)

---

### Story 4: Automatic Tax Calculation

**Priority**: Medium  
**Estimate**: 8 points

**As a** restaurant owner  
**I want** ingredients to automatically use the correct tax rate based on my location  
**So that** I don't have to manually select tax rates for each item

**Acceptance Criteria:**
- [ ] New ingredients default to the tax rate for my site's region
- [ ] I can see which tax region applies (e.g., "Netherlands - Standard VAT")
- [ ] I can override the tax type if needed (high/low/none)
- [ ] The tax rate updates if I change locations
- [ ] Historical invoices maintain their original tax rate

**Technical Notes:**
- Link Food to Site through user's current site
- Implement `Food.get_effective_tax_rate(site)` method
- Use TaxRegion and TaxRate models
- Handle effective date ranges for tax rate changes

**Dependencies:**
- User site selection
- TaxRegion data populated

---

### Story 5: Manage Product Variants

**Priority**: Medium  
**Estimate**: 5 points

**As a** purchasing manager  
**I want to** add multiple package sizes for the same ingredient  
**So that** I can compare costs and choose the best option

**Acceptance Criteria:**
- [ ] I can add multiple variants with different barcodes
- [ ] Each variant has a size (e.g., "500g", "1kg", "5lb")
- [ ] Each variant has a price
- [ ] Variants are saved to the database
- [ ] I can edit or remove variants
- [ ] I can mark one variant as preferred

**Technical Notes:**
- Variants stored in package_variants JSONField
- UI for adding/editing/removing variants
- Validation: unique barcodes per ingredient

**Dependencies:**
- None (field exists, just needs UI polish)

---

## API Contracts

### 1. Food/Ingredient Endpoints

#### GET /api/food/
**Description**: List all ingredients for the current space

**Response**:
```json
{
  "count": 150,
  "results": [
    {
      "id": 123,
      "name": "Fresh Basil",
      "plural_name": "Fresh Basil",
      "category": "Vegetables",
      "preferred_unit": {
        "id": 1,
        "name": "bunch",
        "plural_name": "bunches"
      },
      "preferred_shopping_unit": {
        "id": 1,
        "name": "bunch",
        "plural_name": "bunches"
      },
      "barcode": "1234567890123",
      "upc": null,
      "tax_type": "low",
      "pack_size": "12.00",
      "pack_unit": {
        "id": 2,
        "name": "g",
        "plural_name": "g"
      },
      "cost_per_pack": "4.50",
      "unit_cost": "0.3750",
      "nutritional_info": {
        "calories": 23,
        "protein": 3.2,
        "carbs": 2.6,
        "fat": 0.6,
        "fiber": 1.6,
        "sodium": 4
      },
      "unit_equivalency": {
        "base_quantity": 1,
        "base_unit": "bunch",
        "equivalent_quantity": 50,
        "equivalent_unit": "g"
      },
      "package_variants": [
        {
          "barcode": "1234567890124",
          "size": "500g",
          "price": "8.50",
          "supplier_id": 1
        }
      ],
      "created_at": "2025-10-01T10:30:00Z"
    }
  ]
}
```

#### POST /api/food/
**Description**: Create a new ingredient

**Request**:
```json
{
  "name": "Fresh Basil",
  "category": "Vegetables",
  "barcode": "1234567890123",
  "tax_type": "low",
  "pack_size": "12.00",
  "cost_per_pack": "4.50",
  "nutritional_info": {
    "calories": 23,
    "protein": 3.2,
    "carbs": 2.6,
    "fat": 0.6
  },
  "unit_equivalency": {
    "base_quantity": 1,
    "base_unit": "bunch",
    "equivalent_quantity": 50,
    "equivalent_unit": "g"
  },
  "package_variants": []
}
```

**Response**: Same as GET (single item)

#### PATCH /api/food/{id}/
**Description**: Update an existing ingredient

**Request**: Partial update with any fields from POST
**Response**: Updated ingredient object

---

### 2. Unit Endpoints

#### GET /api/unit/
**Description**: List all units for the current space

**Response**:
```json
{
  "count": 25,
  "results": [
    {
      "id": 1,
      "name": "g",
      "plural_name": "g",
      "description": "gram"
    },
    {
      "id": 2,
      "name": "kg",
      "plural_name": "kg",
      "description": "kilogram"
    }
  ]
}
```

#### POST /api/unit/
**Description**: Create a new unit (or return existing)

**Request**:
```json
{
  "name": "bunch",
  "plural_name": "bunches",
  "description": "A bunch of herbs"
}
```

**Response**: Unit object

---

### 3. Supplier Account Endpoints

#### GET /api/supplier-account/
**Description**: List all active supplier accounts for the current user

**Response**:
```json
{
  "count": 5,
  "results": [
    {
      "id": 1,
      "supermarket": {
        "id": 10,
        "name": "Metro Cash & Carry"
      },
      "supermarket_name": "Metro Cash & Carry",
      "account_number": "ACC-12345",
      "account_barcode": "1234567890128",
      "user": 1,
      "site_name": "Main Kitchen",
      "credit_limit": "5000.00",
      "payment_terms": "Net 30",
      "is_active": true
    }
  ]
}
```

---

### 4. Tax Region Endpoints

#### GET /api/tax-region/
**Description**: List all tax regions

**Query Parameters**:
- `country` (optional): Filter by country
- `is_active` (optional): Filter active regions

**Response**:
```json
{
  "count": 3,
  "results": [
    {
      "id": 1,
      "country": "Netherlands",
      "region": "",
      "name": "Netherlands VAT",
      "tax_id_required": true,
      "tax_id_format": "NL999999999B99",
      "is_active": true,
      "tax_rates": [
        {
          "id": 1,
          "tax_type": "standard",
          "rate": "21.00",
          "effective_from": "2019-01-01",
          "effective_to": null,
          "applies_to_food": true
        },
        {
          "id": 2,
          "tax_type": "reduced",
          "rate": "9.00",
          "effective_from": "2019-01-01",
          "effective_to": null,
          "applies_to_food": true
        }
      ]
    }
  ]
}
```

#### GET /api/tax-region/{id}/effective_rates/
**Description**: Get currently effective tax rates for a region

**Response**:
```json
[
  {
    "id": 1,
    "tax_type": "standard",
    "rate": "21.00",
    "description": "Standard VAT rate"
  },
  {
    "id": 2,
    "tax_type": "reduced",
    "rate": "9.00",
    "description": "Reduced VAT rate for food"
  }
]
```

---

## Implementation Tasks

### Phase 1: Critical Backend Fixes (Week 1)

#### Task 1.1: Add Supplier Link to Food Model
**File**: `zintli/cookbook/models.py`  
**Estimate**: 2 hours  
**Priority**: Critical

**Description**: Add foreign key to link Food items to a preferred supplier account.

**Steps**:
1. Add field to Food model:
```python
preferred_supplier = models.ForeignKey(
    SupplierAccount, 
    on_delete=models.SET_NULL, 
    null=True, 
    blank=True,
    related_name='preferred_foods',
    help_text='Preferred supplier for this ingredient'
)
```

2. Create migration:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py makemigrations --name add_preferred_supplier_to_food
```

3. Apply migration:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py migrate
```

**Acceptance Criteria**:
- [ ] Migration created successfully
- [ ] Migration applied without errors
- [ ] Food model has preferred_supplier field
- [ ] Relationship is nullable (existing foods not affected)

---

#### Task 1.2: Add Automatic Unit Cost Calculation
**File**: `zintli/cookbook/models.py`  
**Estimate**: 1 hour  
**Priority**: High

**Description**: Add method to auto-calculate unit cost when pack size or cost changes.

**Steps**:
1. Add method to Food model:
```python
def calculate_unit_cost(self):
    """Calculate cost per preferred unit from pack size and cost"""
    if self.pack_size and self.cost_per_pack and self.pack_size > 0:
        self.unit_cost = self.cost_per_pack / self.pack_size
    else:
        self.unit_cost = None
    return self.unit_cost

def save(self, *args, **kwargs):
    # Auto-calculate unit cost before saving
    if self.pack_size and self.cost_per_pack:
        self.calculate_unit_cost()
    super().save(*args, **kwargs)
```

**Acceptance Criteria**:
- [ ] Method calculates unit cost correctly
- [ ] Handles division by zero
- [ ] Handles null values
- [ ] Automatic on save

---

#### Task 1.3: Add Tax Rate Lookup Method
**File**: `zintli/cookbook/models.py`  
**Estimate**: 3 hours  
**Priority**: Medium

**Description**: Add method to get effective tax rate for an ingredient based on site.

**Steps**:
1. Add method to Food model:
```python
def get_effective_tax_rate(self, site=None):
    """
    Get the effective tax rate for this food item
    
    Args:
        site: Site object (uses preferred_supplier.site if not provided)
    
    Returns:
        TaxRate object or None
    """
    from django.utils import timezone
    from django.db.models import Q
    
    # Determine tax region
    tax_region = None
    if site and site.tax_region:
        tax_region = site.tax_region
    elif self.preferred_supplier and hasattr(self.preferred_supplier, 'site'):
        tax_region = self.preferred_supplier.site.tax_region
    
    if not tax_region:
        return None
    
    # Get effective rate for this food's tax_type
    today = timezone.now().date()
    
    return tax_region.tax_rates.filter(
        tax_type=self.get_tax_type_for_rate(),
        is_active=True,
        effective_from__lte=today
    ).filter(
        Q(effective_to__gte=today) | Q(effective_to__isnull=True)
    ).first()

def get_tax_type_for_rate(self):
    """Map food tax_type to TaxRate tax_type"""
    mapping = {
        'high': 'standard',
        'low': 'reduced',
        'none': 'exempt'
    }
    return mapping.get(self.tax_type, 'standard')
```

**Acceptance Criteria**:
- [ ] Returns correct TaxRate for site
- [ ] Handles missing tax region gracefully
- [ ] Respects effective date ranges
- [ ] Maps tax types correctly

---

### Phase 2: Mobile Transformation Layer (Week 1-2)

#### Task 2.1: Fix transformFoodToIngredient
**File**: `zintli-mobile/src/services/backend-api.ts`  
**Estimate**: 2 hours  
**Priority**: Critical

**Description**: Fix transformation to handle nested Unit objects correctly.

**Steps**:
1. Update transformation function:
```typescript
private transformFoodToIngredient(food: any): Ingredient {
  // Helper to extract unit name
  const getUnitName = (unit: any): string => {
    if (!unit) return '';
    if (typeof unit === 'string') return unit;
    if (typeof unit === 'object' && unit.name) return unit.name;
    return '';
  };

  return {
    id: food.id,
    name: food.name,
    category: food.category || '',
    preferred_unit: getUnitName(food.preferred_unit),
    barcode: food.barcode,
    
    // Handle conversion
    conversion: food.unit_equivalency ? {
      base_quantity: food.unit_equivalency.base_quantity,
      base_unit: food.unit_equivalency.base_unit,
      equivalent_quantity: food.unit_equivalency.equivalent_quantity,
      equivalent_unit: food.unit_equivalency.equivalent_unit,
    } : undefined,
    
    // Handle supplier with proper null checks
    supplier: (food.pack_size && food.cost_per_pack) ? {
      id: food.preferred_supplier?.id,
      name: food.preferred_supplier?.supermarket_name || '',
      pack_size: parseFloat(food.pack_size) || 0,
      pack_unit: getUnitName(food.pack_unit),
      cost_per_pack: parseFloat(food.cost_per_pack) || 0,
      unit_cost: parseFloat(food.unit_cost) || 0,
    } : undefined,
    
    tax_type: food.tax_type || 'low',
    nutritional_values: food.nutritional_info,
    upc: food.upc,
    variants: food.package_variants || [],
    created_at: food.created_at,
  };
}
```

**Acceptance Criteria**:
- [ ] Handles nested Unit objects
- [ ] Handles string unit names
- [ ] Handles null/undefined gracefully
- [ ] All fields map correctly
- [ ] No runtime errors

---

#### Task 2.2: Implement Unit Lookup by Name
**File**: `zintli-mobile/src/services/backend-api.ts`  
**Estimate**: 3 hours  
**Priority**: High

**Description**: Add methods to lookup or create units by name.

**Steps**:
1. Add unit cache and methods:
```typescript
private unitCache: Map<string, any> = new Map();

async getUnits(): Promise<any[]> {
  await this.ensureToken();
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.LIST, {
    method: 'GET',
    cache: true,
  });

  if (response.success) {
    const units = response.data?.results || response.data || [];
    // Update cache
    units.forEach(unit => {
      this.unitCache.set(unit.name.toLowerCase(), unit);
    });
    return units;
  }
  
  return [];
}

async getOrCreateUnit(name: string): Promise<any> {
  if (!name) return null;
  
  // Check cache
  const cached = this.unitCache.get(name.toLowerCase());
  if (cached) return cached;
  
  // Try to find in database
  const units = await this.getUnits();
  const existing = units.find(u => u.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing;
  
  // Create new unit
  await this.ensureToken();
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.CREATE, {
    method: 'POST',
    body: {
      name: name,
      plural_name: name, // Use same for now
      description: '',
    },
  });

  if (response.success) {
    this.unitCache.set(name.toLowerCase(), response.data);
    return response.data;
  }
  
  return null;
}
```

2. Add API endpoints to config:
```typescript
// In src/config/api.ts
UNITS: {
  LIST: '/api/unit/',
  DETAIL: (id: number) => `/api/unit/${id}/`,
  CREATE: '/api/unit/',
}
```

**Acceptance Criteria**:
- [ ] Can fetch all units
- [ ] Can lookup unit by name
- [ ] Can create new unit
- [ ] Units are cached
- [ ] Case-insensitive lookup

---

#### Task 2.3: Complete transformIngredientToFood
**File**: `zintli-mobile/src/services/backend-api.ts`  
**Estimate**: 2 hours  
**Priority**: High

**Description**: Complete the reverse transformation with unit lookup.

**Steps**:
1. Update transformation:
```typescript
private async transformIngredientToFood(ingredient: Partial<Ingredient>): Promise<any> {
  const foodData: any = {
    name: ingredient.name,
    category: ingredient.category,
    barcode: ingredient.barcode,
    tax_type: ingredient.tax_type,
    upc: ingredient.upc,
    package_variants: ingredient.variants,
  };
  
  // Transform conversion
  if (ingredient.conversion) {
    foodData.unit_equivalency = {
      base_quantity: ingredient.conversion.base_quantity,
      base_unit: ingredient.conversion.base_unit,
      equivalent_quantity: ingredient.conversion.equivalent_quantity,
      equivalent_unit: ingredient.conversion.equivalent_unit,
    };
  }
  
  // Transform nutritional values
  if (ingredient.nutritional_values) {
    foodData.nutritional_info = ingredient.nutritional_values;
  }
  
  // Transform supplier info with unit lookup
  if (ingredient.supplier) {
    foodData.pack_size = ingredient.supplier.pack_size;
    foodData.cost_per_pack = ingredient.supplier.cost_per_pack;
    
    // Lookup pack unit by name
    if (ingredient.supplier.pack_unit) {
      const unit = await this.getOrCreateUnit(ingredient.supplier.pack_unit);
      if (unit) {
        foodData.pack_unit = unit.id;
      }
    }
  }
  
  // Lookup preferred unit by name
  if (ingredient.preferred_unit) {
    const unit = await this.getOrCreateUnit(ingredient.preferred_unit);
    if (unit) {
      foodData.preferred_unit = unit.id;
    }
  }
  
  return foodData;
}
```

2. Update create and update methods to be async:
```typescript
async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'>): Promise<Ingredient> {
  await this.ensureToken();
  console.log('🔨 Creating ingredient in database:', data.name);
  
  // Transform and await unit lookups
  const foodData = await this.transformIngredientToFood(data);
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.CREATE, {
    method: 'POST',
    body: foodData,
  });
  
  // ... rest of method
}
```

**Acceptance Criteria**:
- [ ] Transforms all fields correctly
- [ ] Lookups units by name
- [ ] Creates units if missing
- [ ] Handles async operations
- [ ] No data loss

---

### Phase 3: Mobile UI Enhancements (Week 2)

#### Task 3.1: Add Supplier Selection Dropdown
**File**: `zintli-mobile/app/edit-ingredient.tsx`, `create-ingredient.tsx`  
**Estimate**: 3 hours  
**Priority**: High

**Description**: Add supplier loading and selection functionality.

**Steps**:
1. Update useEffect to load suppliers:
```typescript
useEffect(() => {
  loadSuppliers();
}, []);

const loadSuppliers = async () => {
  try {
    console.log('📦 Loading suppliers from database...');
    const backendAPIService = await import('../src/services/backend-api');
    const accounts = await backendAPIService.default.getSupplierAccounts();
    console.log('✅ Loaded supplier accounts:', accounts.length);
    setSuppliers(accounts);
  } catch (error) {
    console.error('❌ Failed to load suppliers:', error);
    setSuppliers([]);
  }
};
```

2. Add getSupplierAccounts to backend-api:
```typescript
async getSupplierAccounts(): Promise<any[]> {
  await this.ensureToken();
  console.log('📖 Fetching supplier accounts from database...');
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.SUPPLIER_ACCOUNTS.LIST, {
    method: 'GET',
    cache: true,
  });

  if (!response.success) {
    console.warn('⚠️ Failed to fetch supplier accounts');
    return [];
  }

  const accounts = response.data?.results || response.data || [];
  console.log(`✅ Loaded ${accounts.length} supplier accounts from database`);
  return Array.isArray(accounts) ? accounts : [];
}
```

3. Add to API config:
```typescript
SUPPLIER_ACCOUNTS: {
  LIST: '/api/supplier-account/',
  DETAIL: (id: number) => `/api/supplier-account/${id}/`,
}
```

**Acceptance Criteria**:
- [ ] Suppliers load from API
- [ ] Dropdown shows supplier names
- [ ] Selection updates state
- [ ] Works in create and edit modes
- [ ] Handles empty supplier list

---

#### Task 3.2: Add Real-time Cost Updates
**File**: `zintli-mobile/app/edit-ingredient.tsx`, `create-ingredient.tsx`  
**Estimate**: 1 hour  
**Priority**: Medium

**Description**: Update unit cost display when pack size or cost changes.

**Steps**:
1. Add useEffect for calculation:
```typescript
useEffect(() => {
  if (packSize && packCost && preferredUnit) {
    const size = parseFloat(packSize);
    const cost = parseFloat(packCost);
    if (size > 0 && cost >= 0) {
      const unitCost = cost / size;
      console.log(`💰 Calculated unit cost: €${unitCost.toFixed(4)} / ${preferredUnit}`);
    }
  }
}, [packSize, packCost, preferredUnit]);
```

**Acceptance Criteria**:
- [ ] Unit cost updates on pack size change
- [ ] Unit cost updates on pack cost change
- [ ] Shows 4 decimal places
- [ ] Handles zero/negative values
- [ ] Updates immediately

---

#### Task 3.3: Improve Error Handling and Loading States
**Files**: All ingredient screens  
**Estimate**: 2 hours  
**Priority**: Medium

**Description**: Add proper loading states and error messages.

**Steps**:
1. Add loading state:
```typescript
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
```

2. Update loadIngredient:
```typescript
const loadIngredient = async () => {
  setLoading(true);
  setError(null);
  
  try {
    // ... loading logic
  } catch (error) {
    console.error('📖 Error loading ingredient:', error);
    setError('Failed to load ingredient. Please try again.');
    Alert.alert('Error', 'Failed to load ingredient data');
  } finally {
    setLoading(false);
  }
};
```

3. Show loading UI:
```tsx
{loading ? (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={COLORS.primary} />
    <Text style={styles.loadingText}>Loading ingredient...</Text>
  </View>
) : error ? (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{error}</Text>
    <Pressable style={styles.retryButton} onPress={loadIngredient}>
      <Text style={styles.retryButtonText}>Retry</Text>
    </Pressable>
  </View>
) : (
  // ... normal form
)}
```

**Acceptance Criteria**:
- [ ] Shows loading spinner while loading
- [ ] Shows error message on failure
- [ ] Provides retry button
- [ ] Doesn't show form until data loaded
- [ ] Handles network errors gracefully

---

### Phase 4: Testing & Validation (Week 3)

#### Task 4.1: Backend Unit Tests
**File**: `zintli/cookbook/tests/test_food_api.py`  
**Estimate**: 4 hours  
**Priority**: High

**Description**: Create comprehensive backend tests for Food API.

**Steps**:
1. Create test file with fixtures:
```python
from django.test import TestCase
from cookbook.models import Food, Unit, SupplierAccount, TaxRegion, TaxRate
from cookbook.serializer import FoodSerializer

class FoodAPITest(TestCase):
    def setUp(self):
        # Create test units
        self.unit_g = Unit.objects.create(name='g', plural_name='g')
        self.unit_kg = Unit.objects.create(name='kg', plural_name='kg')
        
        # Create test supplier
        self.supplier = SupplierAccount.objects.create(
            supermarket_name='Test Supplier',
            account_number='TEST-001'
        )
        
        # Create test food
        self.food = Food.objects.create(
            name='Test Basil',
            category='Vegetables',
            barcode='1234567890123',
            preferred_unit=self.unit_g,
            pack_size=12,
            pack_unit=self.unit_g,
            cost_per_pack=4.50,
            tax_type='low',
            preferred_supplier=self.supplier
        )
    
    def test_food_serialization(self):
        """Test that Food serializes correctly"""
        serializer = FoodSerializer(self.food)
        data = serializer.data
        
        self.assertEqual(data['name'], 'Test Basil')
        self.assertEqual(data['category'], 'Vegetables')
        self.assertEqual(data['barcode'], '1234567890123')
        self.assertIsNotNone(data['preferred_unit'])
        self.assertEqual(data['preferred_unit']['name'], 'g')
        
    def test_unit_cost_calculation(self):
        """Test automatic unit cost calculation"""
        self.food.pack_size = 10
        self.food.cost_per_pack = 5.00
        self.food.save()
        
        self.assertEqual(self.food.unit_cost, 0.50)
    
    def test_tax_rate_lookup(self):
        """Test tax rate lookup by region"""
        # Create tax region and rate
        region = TaxRegion.objects.create(
            country='Netherlands',
            name='Netherlands VAT'
        )
        rate = TaxRate.objects.create(
            tax_region=region,
            tax_type='reduced',
            rate=9.00,
            effective_from='2019-01-01'
        )
        
        # This would require Site setup - simplified example
        # effective_rate = self.food.get_effective_tax_rate()
        # self.assertEqual(effective_rate.rate, 9.00)
```

**Acceptance Criteria**:
- [ ] Tests cover serialization
- [ ] Tests cover unit cost calculation
- [ ] Tests cover tax lookup
- [ ] Tests cover edge cases
- [ ] All tests pass

---

#### Task 4.2: Mobile Integration Tests
**File**: `zintli-mobile/__tests__/ingredient-management.test.ts`  
**Estimate**: 4 hours  
**Priority**: Medium

**Description**: Create integration tests for ingredient flows.

**Steps**:
1. Test transformation layer:
```typescript
describe('Ingredient Transformation', () => {
  it('should transform Food API response to Ingredient format', () => {
    const foodResponse = {
      id: 123,
      name: 'Fresh Basil',
      category: 'Vegetables',
      preferred_unit: { id: 1, name: 'bunch' },
      barcode: '1234567890123',
      pack_size: '12.00',
      pack_unit: { id: 2, name: 'g' },
      cost_per_pack: '4.50',
      unit_cost: '0.3750',
      tax_type: 'low',
      nutritional_info: { calories: 23 },
    };
    
    const ingredient = transformFoodToIngredient(foodResponse);
    
    expect(ingredient.name).toBe('Fresh Basil');
    expect(ingredient.category).toBe('Vegetables');
    expect(ingredient.preferred_unit).toBe('bunch');
    expect(ingredient.supplier.pack_size).toBe(12);
    expect(ingredient.supplier.unit_cost).toBe(0.375);
  });
  
  it('should handle nested Unit objects', () => {
    // Test with both string and object units
  });
  
  it('should handle null values gracefully', () => {
    // Test with minimal data
  });
});
```

**Acceptance Criteria**:
- [ ] Tests cover transformation both directions
- [ ] Tests cover null handling
- [ ] Tests cover nested objects
- [ ] Tests pass consistently

---

#### Task 4.3: End-to-End Scenarios
**Estimate**: 6 hours  
**Priority**: High

**Description**: Manual testing of complete workflows.

**Test Scenarios**:

1. **Create Ingredient Flow**
   - [ ] Open create ingredient screen
   - [ ] Enter ingredient name
   - [ ] Select category
   - [ ] Scan barcode
   - [ ] Verify barcode fills field
   - [ ] Select supplier
   - [ ] Enter pack size and cost
   - [ ] Verify unit cost calculates
   - [ ] Add nutritional values
   - [ ] Add variant
   - [ ] Save ingredient
   - [ ] Verify appears in list

2. **Edit Ingredient Flow**
   - [ ] Open ingredients list
   - [ ] Tap existing ingredient
   - [ ] Verify all fields pre-populated
   - [ ] Verify category shows correctly
   - [ ] Verify pack size/cost visible
   - [ ] Verify unit cost displayed
   - [ ] Scan new barcode
   - [ ] Verify field updates
   - [ ] Verify stays on edit screen
   - [ ] Modify pack cost
   - [ ] Verify unit cost recalculates
   - [ ] Save changes
   - [ ] Verify list updates

3. **Barcode Scanning Flow**
   - [ ] Open edit ingredient (note ID)
   - [ ] Tap scan button
   - [ ] Camera opens
   - [ ] Scan barcode
   - [ ] Confirmation dialog appears
   - [ ] Tap "Use Barcode"
   - [ ] Return to edit screen
   - [ ] Verify correct ingredient still loaded
   - [ ] Verify barcode field filled
   - [ ] Verify all other data intact

4. **Supplier & Cost Flow**
   - [ ] Create ingredient
   - [ ] Select supplier from dropdown
   - [ ] Enter pack size: 12
   - [ ] Enter pack cost: 24.00
   - [ ] Verify unit cost shows: €2.0000
   - [ ] Change pack size to 24
   - [ ] Verify unit cost updates to €1.0000
   - [ ] Save ingredient
   - [ ] Verify cost in ingredient list

5. **Tax Integration Flow**
   - [ ] Create ingredient with tax type "high"
   - [ ] Verify saves correctly
   - [ ] Edit ingredient
   - [ ] Verify tax type loaded
   - [ ] Change to "low"
   - [ ] Save
   - [ ] Verify updated

**Acceptance Criteria**:
- [ ] All scenarios complete without errors
- [ ] Data persists correctly
- [ ] UI updates properly
- [ ] No console errors
- [ ] Performance acceptable

---

## Test Scenarios

### Scenario 1: Happy Path - Create Complete Ingredient

**Preconditions**:
- User is logged in
- At least one supplier account exists
- User is on the Ingredients tab

**Steps**:
1. Tap the "+" button to create new ingredient
2. Enter name: "Fresh Basil"
3. Select category: "Vegetables"
4. Enter preferred unit: "bunch"
5. Tap "Scan" button next to barcode field
6. Scan barcode: "1234567890123"
7. Confirm in dialog
8. Select supplier: "Metro Cash & Carry"
9. Enter pack size: "12"
10. Enter pack cost: "4.50"
11. Verify unit cost shows: "€0.3750 / bunch"
12. Add nutritional values: Calories: 23, Protein: 3.2
13. Add conversion: 1 bunch = 50 g
14. Add variant: Barcode "9876543210987", Size "500g", Price "8.50"
15. Tap "Add Ingredient"

**Expected Results**:
- Ingredient created successfully
- Appears in ingredients list
- All fields saved correctly
- Unit cost calculated correctly
- Barcode scannable from list

---

### Scenario 2: Edit Existing Ingredient

**Preconditions**:
- "Fresh Basil" ingredient exists from Scenario 1
- User is on Ingredients tab

**Steps**:
1. Tap on "Fresh Basil" in the list
2. Verify all fields populated:
   - Name: "Fresh Basil"
   - Category: "Vegetables" (selected)
   - Preferred unit: "bunch"
   - Barcode: "1234567890123"
   - Supplier: "Metro Cash & Carry" (selected)
   - Pack size: "12"
   - Pack cost: "4.50"
   - Unit cost: "€0.3750 / bunch"
   - Calories: "23"
   - Protein: "3.2"
   - Conversion: 1 bunch = 50 g
   - 1 variant visible
3. Change pack cost to "5.40"
4. Verify unit cost updates to "€0.4500 / bunch"
5. Tap "Save Changes"

**Expected Results**:
- Changes saved successfully
- Returns to ingredients list
- Updated cost visible in list
- Edit again shows new values

---

### Scenario 3: Barcode Scanning in Edit Mode

**Preconditions**:
- "Fresh Basil" ingredient exists (ID: 123)
- User is editing the ingredient

**Steps**:
1. Open "Fresh Basil" for editing (ID: 123)
2. Note current barcode: "1234567890123"
3. Tap "Scan" button
4. Camera opens with barcode scanner
5. Scan new barcode: "5449000000996"
6. Dialog shows: "Barcode: 5449000000996. Use this barcode?"
7. Tap "Use Barcode"
8. Verify returns to edit screen
9. Verify ingredient name still "Fresh Basil"
10. Verify all other fields still populated
11. Verify barcode field now shows: "5449000000996"
12. Tap "Save Changes"

**Expected Results**:
- Navigation works correctly
- Ingredient ID preserved
- All data intact after scan
- Barcode updated successfully
- Save works correctly

---

### Scenario 4: Error Handling - Invalid Data

**Preconditions**:
- User is creating new ingredient

**Steps**:
1. Enter name: "Test Item"
2. Leave category empty
3. Enter pack size: "0"
4. Enter pack cost: "-10"
5. Tap "Add Ingredient"

**Expected Results**:
- Validation error shown
- User prompted to:
  - Select a category
  - Enter valid pack size (> 0)
  - Enter valid cost (>= 0)
- Form not submitted
- Data preserved in form

---

### Scenario 5: Network Error Handling

**Preconditions**:
- User has no internet connection

**Steps**:
1. Disable network
2. Open ingredients list
3. Attempt to load ingredients

**Expected Results**:
- Loading spinner shows briefly
- Error message displays: "Failed to load ingredients. Please check your connection."
- Retry button available
- No crash or blank screen

---

## Success Criteria

### Must Have (MVP)

- [x] Database migration applied successfully
- [x] Edit ingredient loads all existing data
- [x] Barcode scanning fills field correctly
- [x] Pack size and cost inputs visible
- [x] Unit cost displays correctly
- [ ] Supplier dropdown loads from API
- [ ] Data persists to database
- [ ] Variants save and load
- [ ] No critical bugs

### Should Have

- [ ] Tax type selection functional
- [ ] Nutritional values save/load
- [ ] Unit autocomplete/dropdown
- [ ] Real-time cost calculation
- [ ] Error messages user-friendly
- [ ] Loading states smooth

### Could Have

- [ ] Automatic tax calculation based on supplier
- [ ] Tax rate display with percentage
- [ ] Variant management UI polished
- [ ] Barcode duplicate detection
- [ ] Supplier cost history
- [ ] Bulk import ingredients

### Won't Have (Out of Scope)

- Multiple supplier support per ingredient
- Price tracking over time
- Inventory management integration
- Multi-currency support
- Recipe cost rollup (separate feature)

---

## Risks & Mitigation

### Risk 1: API Performance with Large Datasets
**Impact**: High  
**Likelihood**: Medium  
**Mitigation**: 
- Implement pagination
- Add search/filter
- Cache frequently used data
- Load suppliers on demand

### Risk 2: Unit Name Inconsistencies
**Impact**: Medium  
**Likelihood**: High  
**Mitigation**:
- Standardize unit names
- Add autocomplete
- Create unit lookup table
- Validation on input

### Risk 3: Database Migration Issues
**Impact**: High  
**Likelihood**: Low  
**Mitigation**:
- Test migration on staging
- Backup database before migration
- Have rollback plan
- Monitor migration execution

### Risk 4: Mobile App Data Loss
**Impact**: High  
**Likelihood**: Low  
**Mitigation**:
- Implement auto-save drafts
- Add confirmation dialogs
- Show save indicators
- Handle network errors gracefully

---

## Timeline

### Week 1: Backend & Critical Fixes
- **Days 1-2**: Backend model changes, migrations
- **Days 3-4**: Transformation layer fixes
- **Day 5**: Testing, bug fixes

### Week 2: UI & Integration
- **Days 1-2**: Supplier loading, UI enhancements
- **Days 3-4**: Unit management, dropdowns
- **Day 5**: Integration testing

### Week 3: Testing & Polish
- **Days 1-2**: End-to-end testing
- **Days 3-4**: Bug fixes, polish
- **Day 5**: Documentation, deployment

---

## Deployment Plan

### Pre-Deployment
1. [ ] All tests passing
2. [ ] Code review completed
3. [ ] Database backup created
4. [ ] Migration tested on staging
5. [ ] Release notes prepared

### Deployment Steps
1. [ ] Apply database migration
2. [ ] Deploy backend changes
3. [ ] Restart Django container
4. [ ] Deploy mobile app update
5. [ ] Verify critical flows work
6. [ ] Monitor error logs

### Post-Deployment
1. [ ] Smoke test critical paths
2. [ ] Monitor error rates
3. [ ] Check database integrity
4. [ ] Gather user feedback
5. [ ] Address urgent issues

### Rollback Plan
If critical issues found:
1. Revert mobile app to previous version
2. Revert backend code
3. Restore database from backup (if needed)
4. Investigate and fix
5. Re-deploy when ready

---

## Appendix

### A. Database Schema Changes

**Migration 0234**: Add category, nutritional_info, unit_equivalency
```sql
ALTER TABLE cookbook_food 
ADD COLUMN category VARCHAR(50) NULL,
ADD COLUMN nutritional_info JSONB NULL,
ADD COLUMN unit_equivalency JSONB NULL;
```

**Migration 0235**: Add preferred_supplier
```sql
ALTER TABLE cookbook_food 
ADD COLUMN preferred_supplier_id INTEGER NULL,
ADD CONSTRAINT fk_preferred_supplier 
    FOREIGN KEY (preferred_supplier_id) 
    REFERENCES cookbook_supplieraccount(id) 
    ON DELETE SET NULL;
```

### B. API Endpoint Reference

- **Food**: `/api/food/`
- **Units**: `/api/unit/`
- **Supplier Accounts**: `/api/supplier-account/`
- **Tax Regions**: `/api/tax-region/`
- **Tax Rates**: `/api/tax-rate/`

### C. TypeScript Interfaces

See API Contracts section for complete interface definitions.

### D. Testing Checklist

See Test Scenarios section for comprehensive test cases.

---

**Document Version**: 1.0  
**Last Updated**: 2025-10-14  
**Authors**: Development Team, Product Owner  
**Status**: Active Development

