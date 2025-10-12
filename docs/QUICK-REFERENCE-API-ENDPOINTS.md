# Quick Reference: API Endpoints Status

## Status Legend
- ✅ **Working** - Endpoint exists and functional
- ⚠️ **Partial** - Exists but incomplete/different structure
- ❌ **Missing** - Needs to be created
- 🔧 **In Progress** - Currently being implemented

---

## Authentication Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api-token-auth/` | POST | ✅ Working | Django default token auth |
| `/api/auth/login/` | POST | ❌ Missing | **TASK 1.1** - Mobile app expects this |
| `/api/auth/logout/` | POST | ❌ Missing | **TASK 1.1** |
| `/api/auth/refresh/` | POST | ❌ Missing | **TASK 1.1** |
| `/api/auth/profile/` | GET | ❌ Missing | **TASK 1.1** |

---

## Recipe Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/recipe/` | GET | ✅ Working | List recipes |
| `/api/recipe/` | POST | ✅ Working | Create recipe |
| `/api/recipe/{id}/` | GET | ✅ Working | Get recipe details |
| `/api/recipe/{id}/` | PUT | ✅ Working | Update recipe |
| `/api/recipe/{id}/` | DELETE | ✅ Working | Delete recipe |
| `/api/recipe/search/` | GET | ✅ Working | Search recipes |
| `/api/recipe/{id}/versions/` | GET | ❌ Missing | **TASK 1.2** - Version history |
| `/api/recipe/{id}/approve/` | POST | ❌ Missing | **TASK 1.2** - Approve recipe |
| `/api/recipe/{id}/revert/` | POST | ❌ Missing | **TASK 1.2** - Revert version |

---

## Food/Ingredient Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/food/` | GET | ✅ Working | List ingredients |
| `/api/food/` | POST | ✅ Working | Create ingredient |
| `/api/food/{id}/` | GET | ✅ Working | Get ingredient |
| `/api/food/{id}/` | PUT | ✅ Working | Update ingredient |
| `/api/food/{id}/` | DELETE | ✅ Working | Delete ingredient |
| `/api/food/search/` | GET | ⚠️ Partial | **TASK 1.3** - Extend with barcode/UPC search |
| `/api/food/scan/` | POST | ❌ Missing | **TASK 1.3** - Barcode scanning |

---

## Shopping List Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/shopping-list/` | GET | ✅ Working | List shopping lists |
| `/api/shopping-list/` | POST | ✅ Working | Create shopping list |
| `/api/shopping-list/{id}/` | GET | ✅ Working | Get shopping list |
| `/api/shopping-list/{id}/` | PUT | ✅ Working | Update shopping list |
| `/api/shopping-list/{id}/` | DELETE | ✅ Working | Delete shopping list |
| `/api/shopping-list/{id}/items/` | GET | ⚠️ Partial | Basic items, needs invoice matching |
| `/api/shopping-list/{id}/items/` | POST | ⚠️ Partial | Add item |
| `/api/shopping-list/{id}/items/{itemId}/` | PUT | ⚠️ Partial | Update item |
| `/api/shopping-list/{id}/items/{itemId}/` | DELETE | ⚠️ Partial | Delete item |

---

## Organization Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/organizations/` | GET | ❌ Missing | **TASK 2.1** - List organizations |
| `/api/organizations/` | POST | ❌ Missing | **TASK 2.1** - Create organization |
| `/api/organizations/{id}/` | GET | ❌ Missing | **TASK 2.1** - Get organization |
| `/api/organizations/{id}/` | PUT | ❌ Missing | **TASK 2.1** - Update organization |
| `/api/organizations/{id}/` | DELETE | ❌ Missing | **TASK 2.1** - Delete organization |

---

## Site Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/sites/` | GET | ❌ Missing | **TASK 2.2** - List sites |
| `/api/sites/` | POST | ❌ Missing | **TASK 2.2** - Create site |
| `/api/sites/{id}/` | GET | ❌ Missing | **TASK 2.2** - Get site |
| `/api/sites/{id}/` | PUT | ❌ Missing | **TASK 2.2** - Update site |
| `/api/sites/{id}/` | DELETE | ❌ Missing | **TASK 2.2** - Delete site |

---

## Tax Management Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/tax-regions/` | GET | ❌ Missing | **TASK 3.1** - List tax regions |
| `/api/tax-rates/` | GET | ❌ Missing | **TASK 3.1** - List tax rates |
| `/api/tax-rates/{id}/` | PUT | ❌ Missing | **TASK 3.1** - Update tax rate |
| `/api/sites/{id}/tax-rates/` | GET | ❌ Missing | **TASK 3.1** - Get site tax rates |
| `/api/sites/{id}/tax-overrides/` | POST | ❌ Missing | **TASK 3.1** - Set tax override |
| `/api/sites/{id}/tax-overrides/{type}/` | DELETE | ❌ Missing | **TASK 3.1** - Remove override |

---

## Production Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/production/mep/` | GET | ❌ Missing | **TASK 4.1** - Get MEP data |
| `/api/production/batches/` | GET | ❌ Missing | **TASK 4.1** - List batches |
| `/api/production/batches/` | POST | ❌ Missing | **TASK 4.1** - Create batch |
| `/api/production/batches/{id}/` | GET | ❌ Missing | **TASK 4.1** - Get batch |
| `/api/production/batches/{id}/` | PUT | ❌ Missing | **TASK 4.1** - Update batch |
| `/api/production/batches/{id}/analytics/` | GET | ❌ Missing | **TASK 4.1** - Batch analytics |

---

## Invoice Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/invoices/` | GET | ❌ Missing | **TASK 5.1** - List invoices |
| `/api/invoices/` | POST | ❌ Missing | **TASK 5.1** - Create invoice |
| `/api/invoices/{id}/` | GET | ❌ Missing | **TASK 5.1** - Get invoice |
| `/api/invoices/{id}/` | PUT | ❌ Missing | **TASK 5.1** - Update invoice |
| `/api/invoices/{id}/` | DELETE | ❌ Missing | **TASK 5.1** - Delete invoice |
| `/api/invoices/{id}/approve/` | POST | ❌ Missing | **TASK 5.1** - Approve invoice |
| `/api/invoices/{id}/line-items/` | GET | ❌ Missing | **TASK 5.1** - Get line items |
| `/api/invoices/{id}/match-shopping-list/` | POST | ❌ Missing | **TASK 5.1** - Match to shopping list |
| `/api/invoices/{id}/resolve-discrepancies/` | POST | ❌ Missing | **TASK 5.1** - Resolve discrepancies |

---

## Expense Analytics Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/expense-analytics/` | GET | ❌ Missing | **TASK 6.1** - Get expense analytics |
| `/api/expense-analytics/suppliers/` | GET | ❌ Missing | **TASK 6.1** - Supplier analytics |
| `/api/expense-analytics/trends/` | GET | ❌ Missing | **TASK 6.1** - Expense trends |
| `/api/expense-analytics/budget-variance/` | GET | ❌ Missing | **TASK 6.1** - Budget variance |
| `/api/expense-records/` | GET | ❌ Missing | **TASK 6.1** - List expense records |
| `/api/expense-records/` | POST | ❌ Missing | **TASK 6.1** - Create expense record |

---

## Report Endpoints

| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/reports/cost-summary/` | GET | ❌ Missing | **TASK 6.2** - Cost summary report |
| `/api/reports/supplier-performance/` | GET | ❌ Missing | **TASK 6.2** - Supplier performance |
| `/api/reports/production-efficiency/` | GET | ❌ Missing | **TASK 6.2** - Production efficiency |
| `/api/reports/profit-margin/` | GET | ❌ Missing | **TASK 6.2** - Profit margin analysis |

---

## Summary Statistics

| Category | Total Endpoints | Working | Partial | Missing |
|----------|----------------|---------|---------|---------|
| **Authentication** | 5 | 1 (20%) | 0 (0%) | 4 (80%) |
| **Recipes** | 9 | 6 (67%) | 0 (0%) | 3 (33%) |
| **Ingredients** | 7 | 5 (71%) | 1 (14%) | 1 (14%) |
| **Shopping Lists** | 9 | 5 (56%) | 4 (44%) | 0 (0%) |
| **Organizations** | 5 | 0 (0%) | 0 (0%) | 5 (100%) |
| **Sites** | 5 | 0 (0%) | 0 (0%) | 5 (100%) |
| **Tax Management** | 6 | 0 (0%) | 0 (0%) | 6 (100%) |
| **Production** | 6 | 0 (0%) | 0 (0%) | 6 (100%) |
| **Invoices** | 9 | 0 (0%) | 0 (0%) | 9 (100%) |
| **Analytics** | 6 | 0 (0%) | 0 (0%) | 6 (100%) |
| **Reports** | 4 | 0 (0%) | 0 (0%) | 4 (100%) |
| **TOTAL** | **71** | **17 (24%)** | **5 (7%)** | **49 (69%)** |

---

## Priority Implementation Order

### 🔥 URGENT (Must have for basic functionality)
1. Authentication endpoints (4 endpoints) - TASK 1.1
2. Recipe versioning (3 endpoints) - TASK 1.2
3. Ingredient search/scan (2 endpoints) - TASK 1.3

**Subtotal**: 9 endpoints to restore basic mobile app functionality

### 🔴 HIGH (Needed for multi-location support)
4. Organizations (5 endpoints) - TASK 2.1
5. Sites (5 endpoints) - TASK 2.2

**Subtotal**: 10 endpoints for multi-location features

### 🟡 MEDIUM (Business features)
6. Tax management (6 endpoints) - TASK 3.1
7. Production tracking (6 endpoints) - TASK 4.1
8. Invoice management (9 endpoints) - TASK 5.1

**Subtotal**: 21 endpoints for business operations

### 🟢 LOW (Analytics & BI)
9. Expense analytics (6 endpoints) - TASK 6.1
10. Reports (4 endpoints) - TASK 6.2

**Subtotal**: 10 endpoints for business intelligence

---

## Testing Each Endpoint

### Example Test Scripts

**Test Authentication**:
```bash
# Login
curl -X POST http://localhost:18080/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "test123"}'

# Expected Response:
{
  "token": "abc123...",
  "user": {
    "id": 1,
    "email": "test@example.com",
    "first_name": "Test",
    "last_name": "User"
  }
}
```

**Test Recipe Versions**:
```bash
# List versions
curl -X GET http://localhost:18080/api/recipe/1/versions/ \
  -H "Authorization: Token YOUR_TOKEN"

# Expected Response:
[
  {
    "id": 1,
    "version_number": 2,
    "name": "Updated Recipe Name",
    "approved_by": "John Doe",
    "approved_at": "2025-10-12T10:30:00Z",
    "created_at": "2025-10-12T10:00:00Z"
  },
  {
    "id": 0,
    "version_number": 1,
    "name": "Original Recipe Name",
    "approved_by": null,
    "approved_at": null,
    "created_at": "2025-10-11T14:00:00Z"
  }
]
```

**Test Barcode Scan**:
```bash
# Scan barcode
curl -X POST http://localhost:18080/api/food/scan/ \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "1234567890123"}'

# Expected Response (found):
{
  "id": 42,
  "name": "Organic Tomatoes",
  "barcode": "1234567890123",
  "category": "Vegetables",
  "unit": "kg",
  "cost_per_pack": 3.50
}

# Expected Response (not found):
{
  "error": "Product not found",
  "barcode": "1234567890123",
  "suggestion": "Create new ingredient"
}
```

---

## Mobile App Integration Notes

### Current Situation
The mobile app (`zintli-mobile`) is configured to call these endpoints via:
- `zintli-mobile/src/config/api.ts` - API endpoint definitions
- `zintli-mobile/src/services/api.ts` - API service wrapper
- `zintli-mobile/src/services/backend.ts` - Backend integration

### After Implementation
Once all endpoints are implemented:
1. Mobile app should work without code changes (endpoints match expectations)
2. Remove AsyncStorage fallbacks for Organizations, Users, Sites
3. Data will sync with backend database
4. No more data loss on app reinstall

### Testing Mobile Integration
```bash
# Start Django backend
cd /var/www/vhosts/zintli.app/httpdocs/zintli
python manage.py runserver 0.0.0.0:18080

# Start mobile app (in another terminal)
cd /var/www/vhosts/zintli.app/httpdocs/zintli-mobile
npm start

# Test on device/emulator
# All features should now work!
```

---

**Last Updated**: October 12, 2025  
**Document Version**: 1.0  
**Next Update**: After each phase completion

