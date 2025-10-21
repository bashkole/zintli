# Ingredient Management System - Implementation Tasks

**Project**: Zintli Mobile App  
**Epic**: Ingredient Management Fixes  
**Sprint**: Week 42-44 (2025)  
**Status**: In Progress

---

## Task Overview

This document provides a detailed, dependency-ordered task breakdown for fixing and enhancing the ingredient management system. Tasks are numbered sequentially with clear dependencies and acceptance criteria.

**Total Tasks**: 28  
**Estimated Effort**: 80-100 hours  
**Timeline**: 3 weeks  

---

## Task Categories

- **Setup**: Environment and dependencies (T001-T002)
- **Backend**: Django models, serializers, APIs (T003-T009)
- **Mobile**: Transformation layer and API integration (T010-T016)
- **UI**: Mobile interface improvements (T017-T022)
- **Testing**: Unit, integration, and E2E tests (T023-T026)
- **Deployment**: Migration and release (T027-T028)

---

## Phase 1: Setup & Backend Foundation

### T001: Verify Development Environment
**Priority**: Critical  
**Estimate**: 0.5 hours  
**Dependencies**: None  
**Parallel**: No

**Description**: Verify all development tools and environments are properly configured.

**Steps**:
1. Verify Docker containers running:
   ```bash
   docker ps | grep zintli
   ```
2. Verify database connection:
   ```bash
   docker exec zintli_backend /opt/recipes/venv/bin/python manage.py check
   ```
3. Verify mobile app builds:
   ```bash
   cd zintli-mobile && npm run android/ios
   ```

**Acceptance Criteria**:
- [ ] `zintli_backend` container running
- [ ] `zintli_db` container healthy
- [ ] Database migrations up to date
- [ ] Mobile app builds without errors
- [ ] No critical linter errors

**Files**: N/A

---

### T002: Create Feature Branch
**Priority**: Critical  
**Estimate**: 0.25 hours  
**Dependencies**: T001  
**Parallel**: No

**Description**: Create dedicated feature branch for ingredient management fixes.

**Steps**:
```bash
cd /var/www/vhosts/zintli.app/httpdocs
git checkout -b feature/ingredient-management-fixes
git push -u origin feature/ingredient-management-fixes
```

**Acceptance Criteria**:
- [ ] Branch created from main/develop
- [ ] Branch pushed to remote
- [ ] Branch name follows convention

**Files**: N/A

---

### T003: Add Preferred Supplier to Food Model
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T002  
**Parallel**: No

**Description**: Add foreign key relationship between Food and SupplierAccount.

**Files**:
- `zintli/cookbook/models.py`

**Steps**:
1. Add field to Food model (after line 1127):
```python
# Supplier relationship
preferred_supplier = models.ForeignKey(
    'SupplierAccount', 
    on_delete=models.SET_NULL, 
    null=True, 
    blank=True,
    related_name='preferred_foods',
    help_text='Preferred supplier account for this ingredient'
)
```

2. Create migration:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py makemigrations cookbook --name add_preferred_supplier_to_food
```

3. Review migration file
4. Apply migration:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py migrate
```

**Acceptance Criteria**:
- [ ] Field added to Food model
- [ ] Migration created successfully
- [ ] Migration applied without errors
- [ ] Relationship is nullable
- [ ] Related name works correctly

**Test**:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py shell -c "from cookbook.models import Food; f = Food.objects.first(); print(f.preferred_supplier)"
```

---

### T004: Add Unit Cost Auto-Calculation
**Priority**: High  
**Estimate**: 1.5 hours  
**Dependencies**: T003  
**Parallel**: No

**Description**: Implement automatic unit cost calculation when pack size or cost changes.

**Files**:
- `zintli/cookbook/models.py`

**Steps**:
1. Add method to Food model (after line 1135):
```python
def calculate_unit_cost(self):
    """
    Calculate cost per preferred unit from pack size and cost per pack.
    Returns the calculated unit cost or None if calculation not possible.
    """
    if self.pack_size and self.cost_per_pack:
        try:
            pack_size = float(self.pack_size)
            cost_per_pack = float(self.cost_per_pack)
            if pack_size > 0:
                self.unit_cost = cost_per_pack / pack_size
                return self.unit_cost
        except (ValueError, TypeError):
            pass
    self.unit_cost = None
    return None
```

2. Override save method (after line 1145):
```python
def save(self, *args, **kwargs):
    """Auto-calculate unit cost before saving"""
    if self.pack_size and self.cost_per_pack:
        self.calculate_unit_cost()
    super().save(*args, **kwargs)
```

**Acceptance Criteria**:
- [ ] Method calculates unit cost correctly
- [ ] Handles division by zero gracefully
- [ ] Handles null values
- [ ] Handles invalid types
- [ ] Auto-calculates on save
- [ ] Precision is 4 decimal places

**Test**:
```python
food = Food.objects.create(
    name="Test",
    pack_size=12,
    cost_per_pack=4.50
)
assert food.unit_cost == 0.3750
```

---

### T005: Add Tax Rate Lookup Method
**Priority**: Medium  
**Estimate**: 3 hours  
**Dependencies**: T003  
**Parallel**: Yes [P]

**Description**: Add method to get effective tax rate based on supplier's site.

**Files**:
- `zintli/cookbook/models.py`

**Steps**:
1. Add method to Food model:
```python
def get_effective_tax_rate(self, site=None):
    """
    Get the effective tax rate for this food item based on tax region.
    
    Args:
        site: Site object (optional, uses preferred_supplier.site if not provided)
    
    Returns:
        TaxRate object or None
    """
    from django.utils import timezone
    from django.db.models import Q
    
    # Determine tax region
    tax_region = None
    
    if site and hasattr(site, 'tax_region') and site.tax_region:
        tax_region = site.tax_region
    elif self.preferred_supplier:
        # Try to get site from supplier
        # Note: This requires SupplierAccount to have a site field
        if hasattr(self.preferred_supplier, 'site') and self.preferred_supplier.site:
            tax_region = self.preferred_supplier.site.tax_region
    
    if not tax_region:
        return None
    
    # Map food tax_type to TaxRate tax_type
    tax_type_mapping = {
        'high': 'standard',
        'low': 'reduced', 
        'none': 'exempt'
    }
    rate_tax_type = tax_type_mapping.get(self.tax_type, 'standard')
    
    # Get currently effective rate
    today = timezone.now().date()
    
    return tax_region.tax_rates.filter(
        tax_type=rate_tax_type,
        is_active=True,
        effective_from__lte=today
    ).filter(
        Q(effective_to__gte=today) | Q(effective_to__isnull=True)
    ).first()

def get_tax_amount(self, amount, site=None):
    """Calculate tax amount for a given cost"""
    tax_rate = self.get_effective_tax_rate(site)
    if tax_rate:
        return amount * (tax_rate.rate / 100)
    return 0
```

**Acceptance Criteria**:
- [ ] Returns correct TaxRate for site
- [ ] Maps tax types correctly
- [ ] Handles missing tax region
- [ ] Respects effective date ranges
- [ ] Returns None if no rate found
- [ ] Tax amount calculation works

---

### T006: Update FoodSerializer with Nested Fields
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T003  
**Parallel**: No

**Description**: Update FoodSerializer to include preferred_supplier nested serialization.

**Files**:
- `zintli/cookbook/serializer.py`

**Steps**:
1. Add nested serializer (after line 1040):
```python
preferred_supplier = SupplierAccountSerializer(allow_null=True, required=False, read_only=True)
```

2. Update Meta fields list (line 1146):
```python
fields = (
    'id', 'name', 'plural_name', 'description', 'shopping', 'recipe', 'url', 
    'properties', 'properties_food_amount', 'properties_food_unit', 'fdc_id',
    'food_onhand', 'supermarket_category', 'image', 'parent', 'numchild', 
    'numrecipe', 'inherit_fields', 'full_name', 'ignore_shopping',
    'substitute', 'substitute_siblings', 'substitute_children', 
    'substitute_onhand', 'child_inherit_fields', 'open_data_slug',
    'barcode', 'upc', 'tax_type', 'pack_size', 'pack_unit', 'cost_per_pack', 
    'unit_cost', 'package_variants',
    'category', 'nutritional_info', 'unit_equivalency', 'preferred_unit', 
    'preferred_shopping_unit', 'preferred_supplier',  # Added
)
```

**Acceptance Criteria**:
- [ ] Serializer includes preferred_supplier
- [ ] Nested serializer shows full supplier details
- [ ] Read-only to prevent accidental updates
- [ ] API response includes supplier data
- [ ] No serialization errors

---

### T007: Create Unit Management API Endpoints
**Priority**: High  
**Estimate**: 2 hours  
**Dependencies**: T002  
**Parallel**: Yes [P]

**Description**: Ensure Unit API endpoints exist and are accessible.

**Files**:
- `zintli/cookbook/views/api.py`
- `zintli/cookbook/urls.py`

**Steps**:
1. Verify UnitViewSet exists in views/api.py
2. If missing, add:
```python
class UnitViewSet(LoggingMixin, viewsets.ModelViewSet):
    queryset = Unit.objects
    serializer_class = UnitSerializer
    permission_classes = [CustomIsUser & CustomTokenHasReadWriteScope]
    pagination_class = DefaultPagination
    
    def get_queryset(self):
        return self.queryset.filter(space=self.request.space).order_by('name')
    
    def perform_create(self, serializer):
        serializer.save(space=self.request.space)
```

3. Add to router in urls.py:
```python
router.register(r'unit', UnitViewSet)
```

4. Test endpoint:
```bash
curl -H "Authorization: Bearer <token>" http://localhost:18080/api/unit/
```

**Acceptance Criteria**:
- [ ] GET /api/unit/ returns units
- [ ] POST /api/unit/ creates unit
- [ ] Units scoped to space
- [ ] Pagination works
- [ ] Authentication required

---

### T008: Verify SupplierAccount API
**Priority**: High  
**Estimate**: 1 hour  
**Dependencies**: T002  
**Parallel**: Yes [P]

**Description**: Verify SupplierAccount API is accessible and returns correct data.

**Files**: N/A (verification only)

**Steps**:
1. Test API endpoint:
```bash
curl -H "Authorization: Bearer <token>" \
  http://localhost:18080/api/supplier-account/
```

2. Verify response structure matches expectations
3. Check filtering by user/space works
4. Verify includes supermarket details

**Acceptance Criteria**:
- [ ] Endpoint accessible
- [ ] Returns supplier accounts for user
- [ ] Includes supermarket nested data
- [ ] Includes account_number and barcode
- [ ] Pagination works

---

### T009: Run Backend Unit Tests
**Priority**: High  
**Estimate**: 1 hour  
**Dependencies**: T003, T004, T005, T006  
**Parallel**: No

**Description**: Create and run unit tests for Food model changes.

**Files**:
- `zintli/cookbook/tests/test_food_model.py` (create if needed)

**Steps**:
1. Create test file with tests for:
   - Unit cost calculation
   - Tax rate lookup
   - Supplier relationship
   - Serialization

2. Run tests:
```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py test cookbook.tests.test_food_model
```

**Acceptance Criteria**:
- [ ] All tests pass
- [ ] Coverage > 80% for new code
- [ ] Edge cases covered
- [ ] No regressions

---

## Phase 2: Mobile Transformation Layer

### T010: Fix transformFoodToIngredient - Handle Units
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T009  
**Parallel**: No

**Files**:
- `zintli-mobile/src/services/backend-api.ts`

**Description**: Fix transformation to properly handle nested Unit objects from API.

**Steps**:
1. Update transformation function (around line 67):
```typescript
private transformFoodToIngredient(food: any): Ingredient {
  // Helper function to extract unit name from nested object or string
  const getUnitName = (unit: any): string => {
    if (!unit) return '';
    if (typeof unit === 'string') return unit;
    if (typeof unit === 'object' && unit.name) return unit.name;
    console.warn('⚠️ Unexpected unit format:', unit);
    return '';
  };

  return {
    id: food.id,
    name: food.name || '',
    category: food.category || '',
    preferred_unit: getUnitName(food.preferred_unit),
    barcode: food.barcode,
    
    conversion: food.unit_equivalency ? {
      base_quantity: parseFloat(food.unit_equivalency.base_quantity) || 0,
      base_unit: food.unit_equivalency.base_unit || '',
      equivalent_quantity: parseFloat(food.unit_equivalency.equivalent_quantity) || 0,
      equivalent_unit: food.unit_equivalency.equivalent_unit || '',
    } : undefined,
    
    supplier: (food.pack_size || food.cost_per_pack || food.preferred_supplier) ? {
      id: food.preferred_supplier?.id,
      name: food.preferred_supplier?.supermarket_name || 
            food.preferred_supplier?.supermarket?.name || '',
      pack_size: parseFloat(food.pack_size) || 0,
      pack_unit: getUnitName(food.pack_unit),
      cost_per_pack: parseFloat(food.cost_per_pack) || 0,
      unit_cost: parseFloat(food.unit_cost) || 0,
    } : undefined,
    
    tax_type: food.tax_type || 'low',
    nutritional_values: food.nutritional_info || undefined,
    upc: food.upc,
    variants: Array.isArray(food.package_variants) ? food.package_variants : [],
    created_at: food.created_at,
  };
}
```

**Acceptance Criteria**:
- [ ] Handles nested Unit objects
- [ ] Handles string unit names
- [ ] Handles null/undefined units
- [ ] No runtime errors
- [ ] All fields map correctly
- [ ] Type safety maintained

---

### T011: Add Unit Management Methods
**Priority**: High  
**Estimate**: 3 hours  
**Dependencies**: T007, T010  
**Parallel**: No

**Files**:
- `zintli-mobile/src/services/backend-api.ts`
- `zintli-mobile/src/config/api.ts`

**Description**: Add methods to fetch and create units.

**Steps**:
1. Add to API config (src/config/api.ts):
```typescript
UNITS: {
  LIST: '/api/unit/',
  DETAIL: (id: number) => `/api/unit/${id}/`,
  CREATE: '/api/unit/',
  UPDATE: (id: number) => `/api/unit/${id}/`,
  DELETE: (id: number) => `/api/unit/${id}/`,
}
```

2. Add to backend-api service (after line 200):
```typescript
private unitCache: Map<string, any> = new Map();

/**
 * Get all units from the API
 */
async getUnits(): Promise<any[]> {
  await this.ensureToken();
  console.log('📏 Fetching units from database...');
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.LIST, {
    method: 'GET',
    cache: true,
  });

  if (!response.success) {
    console.warn('⚠️ Failed to fetch units');
    return [];
  }

  const units = response.data?.results || response.data || [];
  console.log(`✅ Loaded ${units.length} units from database`);
  
  // Update cache
  units.forEach((unit: any) => {
    this.unitCache.set(unit.name.toLowerCase(), unit);
  });
  
  return Array.isArray(units) ? units : [];
}

/**
 * Get or create a unit by name
 */
async getOrCreateUnit(name: string): Promise<any> {
  if (!name || name.trim() === '') {
    return null;
  }
  
  const normalizedName = name.trim().toLowerCase();
  
  // Check cache first
  if (this.unitCache.has(normalizedName)) {
    console.log(`✅ Unit "${name}" found in cache`);
    return this.unitCache.get(normalizedName);
  }
  
  // Fetch all units and search
  const units = await this.getUnits();
  const existing = units.find(u => u.name.toLowerCase() === normalizedName);
  
  if (existing) {
    console.log(`✅ Unit "${name}" found in database`);
    return existing;
  }
  
  // Create new unit
  console.log(`🔨 Creating new unit "${name}"...`);
  await this.ensureToken();
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.UNITS.CREATE, {
    method: 'POST',
    body: {
      name: name.trim(),
      plural_name: name.trim(), // Default to same
      description: `Unit: ${name}`,
    },
  });

  if (response.success) {
    this.unitCache.set(normalizedName, response.data);
    console.log(`✅ Created unit "${name}" with ID ${response.data.id}`);
    return response.data;
  }
  
  console.error(`❌ Failed to create unit "${name}"`);
  return null;
}
```

**Acceptance Criteria**:
- [ ] Can fetch all units
- [ ] Can lookup unit by name (case-insensitive)
- [ ] Can create new unit if not exists
- [ ] Units are cached for performance
- [ ] Handles errors gracefully
- [ ] Type-safe

---

### T012: Update transformIngredientToFood with Unit Lookup
**Priority**: High  
**Estimate**: 2 hours  
**Dependencies**: T011  
**Parallel**: No

**Files**:
- `zintli-mobile/src/services/backend-api.ts`

**Description**: Update reverse transformation to lookup/create units by name.

**Steps**:
1. Make method async and update transformation (around line 97):
```typescript
private async transformIngredientToFood(ingredient: Partial<Ingredient>): Promise<any> {
  const foodData: any = {
    name: ingredient.name,
    category: ingredient.category,
    barcode: ingredient.barcode,
    tax_type: ingredient.tax_type || 'low',
    upc: ingredient.upc,
    package_variants: ingredient.variants || [],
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
    
    // Lookup or create pack unit
    if (ingredient.supplier.pack_unit) {
      const packUnit = await this.getOrCreateUnit(ingredient.supplier.pack_unit);
      if (packUnit) {
        foodData.pack_unit = packUnit.id;
      }
    }
    
    // Note: preferred_supplier ID would be set separately if needed
  }
  
  // Lookup or create preferred unit
  if (ingredient.preferred_unit) {
    const preferredUnit = await this.getOrCreateUnit(ingredient.preferred_unit);
    if (preferredUnit) {
      foodData.preferred_unit = preferredUnit.id;
    }
  }
  
  return foodData;
}
```

2. Update create/update methods to be async:
```typescript
async createIngredient(data: Omit<Ingredient, 'id' | 'created_at'>): Promise<Ingredient> {
  await this.ensureToken();
  console.log('🔨 Creating ingredient in database:', data.name);
  
  // Transform with async unit lookups
  const foodData = await this.transformIngredientToFood(data);
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.CREATE, {
    method: 'POST',
    body: foodData,
  });

  if (!response.success) {
    throw new Error(response.error || 'Failed to create ingredient');
  }

  apiService.clearCache();
  console.log('✅ Ingredient created in database, cache cleared');
  return this.transformFoodToIngredient(response.data);
}

async updateIngredient(id: number, data: Partial<Ingredient>): Promise<Ingredient> {
  await this.ensureToken();
  console.log(`🔨 Updating ingredient ${id} in database`);
  
  // Transform with async unit lookups
  const foodData = await this.transformIngredientToFood(data);
  
  const response = await apiService.djangoRequest(API_ENDPOINTS.DJANGO.FOOD.UPDATE(id), {
    method: 'PATCH',
    body: foodData,
  });

  if (!response.success) {
    throw new Error(response.error || 'Failed to update ingredient');
  }

  apiService.clearCache();
  console.log(`✅ Ingredient ${id} updated, cache cleared`);
  return this.transformFoodToIngredient(response.data);
}
```

**Acceptance Criteria**:
- [ ] Transforms all fields correctly
- [ ] Lookups units by name
- [ ] Creates units if missing
- [ ] Handles async properly
- [ ] No data loss in transformation
- [ ] Error handling works

---

### T013: Add Supplier Account Fetching
**Priority**: High  
**Estimate**: 1.5 hours  
**Dependencies**: T008  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/src/services/backend-api.ts`
- `zintli-mobile/src/config/api.ts`

**Description**: Add method to fetch supplier accounts.

**Steps**:
1. Add to API config:
```typescript
SUPPLIER_ACCOUNTS: {
  LIST: '/api/supplier-account/',
  DETAIL: (id: number) => `/api/supplier-account/${id}/`,
}
```

2. Add method to backend-api (after line 205):
```typescript
/**
 * Get all supplier accounts for current user
 */
async getSupplierAccounts(): Promise<any[]> {
  await this.ensureToken();
  console.log('🏪 Fetching supplier accounts from database...');
  
  const response = await apiService.djangoRequest(
    API_ENDPOINTS.DJANGO.SUPPLIER_ACCOUNTS.LIST, 
    {
      method: 'GET',
      cache: true,
    }
  );

  if (!response.success) {
    console.warn('⚠️ Failed to fetch supplier accounts');
    return [];
  }

  const accounts = response.data?.results || response.data || [];
  console.log(`✅ Loaded ${accounts.length} supplier accounts from database`);
  return Array.isArray(accounts) ? accounts : [];
}
```

**Acceptance Criteria**:
- [ ] Fetches supplier accounts
- [ ] Returns array of accounts
- [ ] Includes supermarket details
- [ ] Handles errors gracefully
- [ ] Results are cached

---

### T014: Add Comprehensive Error Handling
**Priority**: Medium  
**Estimate**: 2 hours  
**Dependencies**: T010, T011, T012, T013  
**Parallel**: No

**Files**:
- `zintli-mobile/src/services/backend-api.ts`

**Description**: Add try-catch blocks and error logging throughout transformation layer.

**Steps**:
1. Wrap transformation functions:
```typescript
private transformFoodToIngredient(food: any): Ingredient {
  try {
    // ... existing transformation code
  } catch (error) {
    console.error('❌ Error transforming Food to Ingredient:', error);
    console.error('Food data:', food);
    throw error;
  }
}
```

2. Add validation:
```typescript
private validateFoodData(food: any): boolean {
  if (!food || typeof food !== 'object') {
    console.error('❌ Invalid food data: not an object');
    return false;
  }
  if (!food.id || !food.name) {
    console.error('❌ Invalid food data: missing id or name');
    return false;
  }
  return true;
}
```

**Acceptance Criteria**:
- [ ] All transformation functions wrapped
- [ ] Validation before transformation
- [ ] Detailed error messages
- [ ] Error logging includes data
- [ ] Errors don't crash app

---

### T015: Add Integration Tests for Transformation
**Priority**: Medium  
**Estimate**: 3 hours  
**Dependencies**: T014  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/__tests__/services/backend-api.test.ts` (create)

**Description**: Create tests for transformation layer.

**Steps**:
1. Create test file with test cases
2. Mock API responses
3. Test transformations both directions
4. Test error cases

**Acceptance Criteria**:
- [ ] Tests cover both transformations
- [ ] Tests cover null/undefined handling
- [ ] Tests cover nested objects
- [ ] Tests cover errors
- [ ] All tests pass

---

### T016: Update Type Definitions
**Priority**: Low  
**Estimate**: 1 hour  
**Dependencies**: T010  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/src/services/backend.ts`
- `zintli-mobile/src/types/index.ts`

**Description**: Ensure TypeScript interfaces match API contracts.

**Steps**:
1. Review Ingredient interface
2. Add missing fields
3. Update JSDoc comments
4. Ensure consistency

**Acceptance Criteria**:
- [ ] Interfaces match API
- [ ] No TypeScript errors
- [ ] JSDoc comments complete
- [ ] Optional fields marked correctly

---

## Phase 3: Mobile UI Improvements

### T017: Add Supplier Loading to Edit Screen
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T013  
**Parallel**: No

**Files**:
- `zintli-mobile/app/edit-ingredient.tsx`

**Description**: Load suppliers and populate dropdown on edit screen.

**Steps**:
1. Update useEffect (after line 43):
```typescript
useEffect(() => {
  loadIngredient();
  loadSuppliers();
}, []);

const loadSuppliers = async () => {
  try {
    console.log('📦 Loading suppliers from database...');
    const accounts = await backendService.getSupplierAccounts();
    console.log('✅ Loaded supplier accounts:', accounts.length);
    
    // Map to simpler format for UI
    const mappedSuppliers = accounts.map(account => ({
      id: account.id,
      name: account.supermarket_name || account.supermarket?.name,
      account_number: account.account_number,
    }));
    
    setSuppliers(mappedSuppliers);
  } catch (error) {
    console.error('❌ Failed to load suppliers:', error);
    setSuppliers([]);
  }
};
```

**Acceptance Criteria**:
- [ ] Suppliers load on screen mount
- [ ] Dropdown shows supplier names
- [ ] Selection updates state
- [ ] Handles empty list
- [ ] Shows loading state

---

### T018: Add Supplier Loading to Create Screen
**Priority**: Critical  
**Estimate**: 1 hour  
**Dependencies**: T017  
**Parallel**: No

**Files**:
- `zintli-mobile/app/create-ingredient.tsx`

**Description**: Apply same supplier loading to create screen.

**Steps**:
1. Copy loadSuppliers function from edit screen
2. Add to useEffect
3. Verify dropdown works

**Acceptance Criteria**:
- [ ] Same as T017
- [ ] Consistent with edit screen

---

### T019: Add Real-time Cost Calculation
**Priority**: Medium  
**Estimate**: 1.5 hours  
**Dependencies**: T017  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/app/edit-ingredient.tsx`
- `zintli-mobile/app/create-ingredient.tsx`

**Description**: Add useEffect to recalculate unit cost when pack size/cost changes.

**Steps**:
1. Add to both files (after other useEffects):
```typescript
useEffect(() => {
  if (packSize && packCost && preferredUnit) {
    const size = parseFloat(packSize);
    const cost = parseFloat(packCost);
    
    if (size > 0 && cost >= 0 && !isNaN(size) && !isNaN(cost)) {
      const unitCost = cost / size;
      console.log(`💰 Unit cost: €${unitCost.toFixed(4)} / ${preferredUnit}`);
      // Cost is displayed in JSX, no state needed
    }
  }
}, [packSize, packCost, preferredUnit]);
```

**Acceptance Criteria**:
- [ ] Updates when pack size changes
- [ ] Updates when pack cost changes
- [ ] Shows 4 decimal places
- [ ] Handles invalid input
- [ ] Calculates immediately

---

### T020: Add Loading and Error States
**Priority**: High  
**Estimate**: 2 hours  
**Dependencies**: T017  
**Parallel**: No

**Files**:
- `zintli-mobile/app/edit-ingredient.tsx`

**Description**: Add proper loading/error UI to edit screen.

**Steps**:
1. Add state variables:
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
    // ... existing code
  } catch (error) {
    console.error('📖 Error loading ingredient:', error);
    setError('Failed to load ingredient. Please try again.');
  } finally {
    setLoading(false);
  }
};
```

3. Add loading/error UI:
```tsx
{loading ? (
  <View style={styles.centerContainer}>
    <ActivityIndicator size="large" color={COLORS.primary} />
    <Text style={styles.loadingText}>Loading ingredient...</Text>
  </View>
) : error ? (
  <View style={styles.centerContainer}>
    <Ionicons name="alert-circle" size={48} color={COLORS.error} />
    <Text style={styles.errorText}>{error}</Text>
    <Pressable style={styles.retryButton} onPress={loadIngredient}>
      <Text style={styles.retryButtonText}>Retry</Text>
    </Pressable>
  </View>
) : (
  // ... existing form JSX
)}
```

**Acceptance Criteria**:
- [ ] Shows loading spinner while loading
- [ ] Shows error message on failure
- [ ] Provides retry button
- [ ] Doesn't show form until loaded
- [ ] Handles network errors

---

### T021: Add Input Validation
**Priority**: Medium  
**Estimate**: 2 hours  
**Dependencies**: T020  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/app/edit-ingredient.tsx`
- `zintli-mobile/app/create-ingredient.tsx`

**Description**: Add validation before save.

**Steps**:
1. Add validation function:
```typescript
const validateIngredient = (): boolean => {
  if (!ingredientName.trim()) {
    Alert.alert('Validation Error', 'Ingredient name is required');
    return false;
  }
  
  if (!category) {
    Alert.alert('Validation Error', 'Please select a category');
    return false;
  }
  
  if (!preferredUnit) {
    Alert.alert('Validation Error', 'Preferred unit is required');
    return false;
  }
  
  if (packSize && parseFloat(packSize) <= 0) {
    Alert.alert('Validation Error', 'Pack size must be greater than 0');
    return false;
  }
  
  if (packCost && parseFloat(packCost) < 0) {
    Alert.alert('Validation Error', 'Pack cost cannot be negative');
    return false;
  }
  
  return true;
};
```

2. Add to save handler:
```typescript
const handleSave = async () => {
  if (!validateIngredient()) {
    return;
  }
  
  try {
    // ... existing save code
  } catch (error) {
    // ... error handling
  }
};
```

**Acceptance Criteria**:
- [ ] Validates required fields
- [ ] Validates numeric ranges
- [ ] Shows user-friendly messages
- [ ] Doesn't save invalid data
- [ ] Form retains data after error

---

### T022: Polish UI and Styles
**Priority**: Low  
**Estimate**: 2 hours  
**Dependencies**: T020, T021  
**Parallel**: Yes [P]

**Files**:
- `zintli-mobile/app/edit-ingredient.tsx`
- `zintli-mobile/app/create-ingredient.tsx`

**Description**: Improve visual appearance and consistency.

**Steps**:
1. Ensure consistent spacing
2. Add helpful placeholder text
3. Improve button styling
4. Add icons where helpful
5. Ensure accessibility

**Acceptance Criteria**:
- [ ] Consistent with app design
- [ ] Good spacing/padding
- [ ] Helpful placeholders
- [ ] Accessible labels
- [ ] Responsive layout

---

## Phase 4: Testing & Quality Assurance

### T023: Manual Testing - Create Flow
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T018, T019, T021  
**Parallel**: No

**Description**: Test complete ingredient creation flow.

**Test Cases**:
1. Create ingredient with all fields
2. Create ingredient with minimal fields
3. Test barcode scanning
4. Test supplier selection
5. Test cost calculation
6. Test variant addition
7. Test validation

**Acceptance Criteria**:
- [ ] All test cases pass
- [ ] No console errors
- [ ] Data saves correctly
- [ ] UI responsive
- [ ] Error messages clear

---

### T024: Manual Testing - Edit Flow
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T020, T023  
**Parallel**: No

**Description**: Test complete ingredient editing flow.

**Test Cases**:
1. Edit existing ingredient
2. Verify all fields load
3. Test barcode scanning in edit
4. Test supplier change
5. Test cost update
6. Test variant editing
7. Test data persistence

**Acceptance Criteria**:
- [ ] All test cases pass
- [ ] Data loads correctly
- [ ] Changes save properly
- [ ] No data loss
- [ ] ID preserved during scan

---

### T025: Manual Testing - Error Cases
**Priority**: High  
**Estimate**: 1.5 hours  
**Dependencies**: T024  
**Parallel**: Yes [P]

**Description**: Test error handling.

**Test Cases**:
1. Network disconnected
2. Invalid ingredient ID
3. API returns error
4. Invalid input values
5. Missing required fields

**Acceptance Criteria**:
- [ ] Errors handled gracefully
- [ ] User-friendly messages
- [ ] No crashes
- [ ] Recovery possible

---

### T026: Performance Testing
**Priority**: Medium  
**Estimate**: 2 hours  
**Dependencies**: T024  
**Parallel**: Yes [P]

**Description**: Test with large datasets.

**Test Cases**:
1. List with 100+ ingredients
2. Multiple rapid edits
3. Network latency simulation
4. Memory usage
5. Cache effectiveness

**Acceptance Criteria**:
- [ ] Acceptable load times
- [ ] No memory leaks
- [ ] Cache improves performance
- [ ] Smooth scrolling

---

## Phase 5: Deployment

### T027: Prepare Release Notes
**Priority**: Medium  
**Estimate**: 1 hour  
**Dependencies**: T026  
**Parallel**: Yes [P]

**Description**: Document all changes for release.

**Contents**:
- Bug fixes
- New features
- Migration steps
- Breaking changes (if any)
- User-facing changes

**Acceptance Criteria**:
- [ ] Complete list of changes
- [ ] Migration instructions
- [ ] Known issues documented
- [ ] Screenshots if needed

---

### T028: Deploy to Production
**Priority**: Critical  
**Estimate**: 2 hours  
**Dependencies**: T027  
**Parallel**: No

**Description**: Deploy changes to production.

**Steps**:
1. Backup database
2. Apply migrations
3. Deploy backend
4. Restart containers
5. Deploy mobile app
6. Smoke test
7. Monitor errors

**Acceptance Criteria**:
- [ ] Migrations applied successfully
- [ ] Backend deployed
- [ ] Mobile app updated
- [ ] Smoke tests pass
- [ ] No critical errors

---

## Dependency Graph

```
T001 (Setup)
  └─> T002 (Branch)
       ├─> T003 (Supplier FK) ──> T004 (Unit Cost) ──> T009 (Backend Tests)
       │    │                      │
       │    └──────────────────────┴──> T006 (Serializer)
       │
       ├─> T005 (Tax Rate) [P] ────────────┐
       ├─> T007 (Unit API) [P] ────────────┤──> T009 (Backend Tests)
       └─> T008 (Supplier API) [P] ────────┘
            │
            └──> T013 (Supplier Fetch) [P]
                  │
T009 ──> T010 (Transform Fix) ──> T011 (Unit Methods) ──> T012 (Reverse Transform)
                                    │                       │
                                    └───> T014 (Errors) <───┘
                                            │
                                            ├──> T015 (Tests) [P]
                                            └──> T016 (Types) [P]

T013 ──> T017 (Edit Suppliers) ──> T018 (Create Suppliers)
          │                          │
          ├──> T019 (Cost Calc) [P] ┤
          └──> T020 (Loading/Error)─┴──> T021 (Validation) [P]
                                          │
                                          └──> T022 (Polish) [P]

T018, T019, T021 ──> T023 (Test Create) ──> T024 (Test Edit)
                                               │
                                               ├──> T025 (Test Errors) [P]
                                               └──> T026 (Performance) [P]

T026 ──> T027 (Release Notes) [P] ──> T028 (Deploy)
```

---

## Parallel Execution Groups

**Group 1** (After T002):
- T005 (Tax Rate Method)
- T007 (Unit API)
- T008 (Supplier API Verify)

**Group 2** (After T014):
- T015 (Transformation Tests)
- T016 (Type Definitions)

**Group 3** (After T017):
- T019 (Cost Calculation)

**Group 4** (After T020):
- T021 (Validation)
- T022 (Polish)

**Group 5** (After T024):
- T025 (Error Testing)
- T026 (Performance Testing)

**Group 6** (After T026):
- T027 (Release Notes)

---

## Progress Tracking

| Task | Status | Assignee | Started | Completed |
|------|--------|----------|---------|-----------|
| T001 | ✅ Done | Dev | 2025-10-14 | 2025-10-14 |
| T002 | ✅ Done | Dev | 2025-10-14 | 2025-10-14 |
| T003 | 🔄 In Progress | Dev | 2025-10-14 | - |
| ... | ⏳ Pending | - | - | - |

---

## Notes

- Tasks marked [P] can be executed in parallel with other [P] tasks in the same group
- Each task should be completed and tested before moving to dependent tasks
- Update progress tracking as tasks are completed
- Communicate blockers immediately

---

**Document Version**: 1.0  
**Created**: 2025-10-14  
**Last Updated**: 2025-10-14

