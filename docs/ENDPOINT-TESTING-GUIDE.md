# Endpoint Testing Guide

**Date**: 2025-01-27  
**Status**: Testing Guide Created

---

## ⚠️ **Important Note**

The refactoring has been completed, but **endpoints have not been tested yet**. This guide provides a comprehensive testing plan to verify all endpoints work correctly after the refactoring.

---

## 🧪 **Testing Approach**

### 1. **Quick Smoke Test** (Basic Endpoint Accessibility)

Run the provided test script:
```bash
cd /var/www/vhosts/zintli.app/httpdocs/api
./test-endpoints.sh
```

Or manually test:
```bash
# Health check
curl http://localhost:3000/health

# API docs
curl http://localhost:3000/api-docs

# Protected endpoints (should return 401)
curl http://localhost:3000/api/users
curl http://localhost:3000/api/organizations
curl http://localhost:3000/api/locations
curl http://localhost:3000/api/recipes
curl http://localhost:3000/api/roles
```

### 2. **Authentication Flow Test**

```bash
# 1. Register a new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234!",
    "firstName": "Test",
    "lastName": "User",
    "organizationId": "org-id",
    "roleId": "role-id"
  }'

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234!"
  }'

# Save the accessToken from response

# 3. Test protected endpoint with token
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 3. **Core Endpoint Tests**

#### **Users Endpoints**
```bash
# List users
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer TOKEN"

# Get user by ID
curl http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer TOKEN"

# Update user
curl -X PUT http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName": "Updated"}'
```

#### **Organizations Endpoints**
```bash
# List organizations
curl http://localhost:3000/api/organizations \
  -H "Authorization: Bearer TOKEN"

# Create organization
curl -X POST http://localhost:3000/api/organizations \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Org"}'

# Get organization by ID
curl http://localhost:3000/api/organizations/ORG_ID \
  -H "Authorization: Bearer TOKEN"

# Update organization
curl -X PUT http://localhost:3000/api/organizations/ORG_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Org"}'
```

#### **Locations Endpoints**
```bash
# List locations
curl http://localhost:3000/api/locations \
  -H "Authorization: Bearer TOKEN"

# Create location
curl -X POST http://localhost:3000/api/locations \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Location",
    "organizationId": "ORG_ID",
    "address": {"street": "123 Main St"}
  }'

# Get location by ID
curl http://localhost:3000/api/locations/LOCATION_ID \
  -H "Authorization: Bearer TOKEN"
```

#### **Recipes Endpoints**
```bash
# List recipes
curl http://localhost:3000/api/recipes \
  -H "Authorization: Bearer TOKEN"

# Create recipe
curl -X POST http://localhost:3000/api/recipes \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Recipe",
    "ingredients": [{"name": "Flour", "quantity": 1, "unit": "cup"}],
    "instructions": [{"step": 1, "instruction": "Mix"}],
    "servings": 4
  }'

# Get recipe by ID
curl http://localhost:3000/api/recipes/RECIPE_ID \
  -H "Authorization: Bearer TOKEN"
```

#### **Roles Endpoints**
```bash
# List roles
curl http://localhost:3000/api/roles \
  -H "Authorization: Bearer TOKEN"

# Create role
curl -X POST http://localhost:3000/api/roles \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Role",
    "description": "Test role description",
    "permissions": []
  }'

# Get role by ID
curl http://localhost:3000/api/roles/ROLE_ID \
  -H "Authorization: Bearer TOKEN"
```

#### **Suppliers Endpoints**
```bash
# List suppliers
curl http://localhost:3000/api/suppliers \
  -H "Authorization: Bearer TOKEN"

# Create supplier
curl -X POST http://localhost:3000/api/suppliers \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Supplier",
    "email": "supplier@example.com",
    "organizationId": "ORG_ID"
  }'
```

---

## 🔍 **Potential Issues to Check**

### 1. **Service Instantiation**
- ✅ All services are instantiated correctly in controllers
- ✅ Services use repositories instead of direct Prisma calls
- ⚠️ Check if any service methods have incorrect signatures

### 2. **Repository Exports**
- ✅ All repositories are exported from `api/src/repositories/index.ts`
- ✅ Controllers import repositories correctly

### 3. **Type Mismatches**
- ⚠️ Check if service method signatures match controller calls
- ⚠️ Verify return types match expected response formats

### 4. **Error Handling**
- ⚠️ Verify error handling works correctly
- ⚠️ Check if CustomError is thrown properly
- ⚠️ Ensure error middleware catches all errors

### 5. **Authentication**
- ⚠️ Verify JWT token validation works
- ⚠️ Check if user context is passed correctly to services
- ⚠️ Ensure protected endpoints require authentication

---

## 🐛 **Known Issues to Verify**

### Issue 1: RoleController Method Signature
**Location**: `api/src/api/controllers/roleController.ts:19`

**Potential Issue**: 
```typescript
const result = await roleService.listRoles(organizationId || null, authUser);
```

**Check**: Verify `RoleService.listRoles()` signature matches this call.

### Issue 2: OrganizationController Location Methods
**Location**: `api/src/api/controllers/organizationController.ts:157-233`

**Note**: These methods use repositories directly instead of LocationService. This works but is inconsistent with the architecture.

---

## 📋 **Testing Checklist**

### Core Endpoints
- [ ] `/health` - Health check
- [ ] `/api-docs` - API documentation
- [ ] `/api/auth/register` - User registration
- [ ] `/api/auth/login` - User login
- [ ] `/api/auth/refresh` - Token refresh
- [ ] `/api/auth/logout` - User logout
- [ ] `/api/users` - List users
- [ ] `/api/users/:id` - Get user by ID
- [ ] `/api/organizations` - List organizations
- [ ] `/api/organizations` - Create organization
- [ ] `/api/organizations/:id` - Get organization by ID
- [ ] `/api/organizations/:id` - Update organization
- [ ] `/api/locations` - List locations
- [ ] `/api/locations` - Create location
- [ ] `/api/locations/:id` - Get location by ID
- [ ] `/api/recipes` - List recipes
- [ ] `/api/recipes` - Create recipe
- [ ] `/api/recipes/:id` - Get recipe by ID
- [ ] `/api/roles` - List roles
- [ ] `/api/roles` - Create role
- [ ] `/api/roles/:id` - Get role by ID
- [ ] `/api/suppliers` - List suppliers
- [ ] `/api/suppliers` - Create supplier

### Advanced Endpoints
- [ ] `/api/costing/*` - Costing endpoints
- [ ] `/api/pricing/*` - Pricing endpoints
- [ ] `/api/uploads/*` - Upload endpoints
- [ ] `/api/profitability/*` - Profitability endpoints
- [ ] `/api/reconciliation/*` - Reconciliation endpoints
- [ ] `/api/reports/*` - Reports endpoints

---

## 🚀 **Next Steps**

1. **Run the smoke test script** to verify basic endpoint accessibility
2. **Test authentication flow** to ensure login/registration works
3. **Test each core endpoint** with valid authentication
4. **Check error responses** for invalid requests
5. **Verify data consistency** - ensure created data can be retrieved
6. **Test edge cases** - empty results, invalid IDs, etc.

---

## 📝 **Testing Tools**

### Option 1: cURL (Command Line)
Use the examples above with cURL.

### Option 2: Postman
Import the API routes and create a collection for testing.

### Option 3: Automated Tests
Create integration tests using Jest or similar:
```typescript
describe('API Endpoints', () => {
  it('should return 401 for protected endpoints without token', async () => {
    const response = await request(app).get('/api/users');
    expect(response.status).toBe(401);
  });
});
```

---

## ⚠️ **If Tests Fail**

1. **Check server logs** for error messages
2. **Verify database connection** is working
3. **Check environment variables** are set correctly
4. **Verify Prisma schema** matches database
5. **Check service method signatures** match controller calls
6. **Verify repository methods** return correct types

---

## ✨ **Conclusion**

After completing the refactoring, it's essential to test all endpoints to ensure:
- ✅ No breaking changes
- ✅ Authentication works correctly
- ✅ Data is retrieved/created correctly
- ✅ Error handling works as expected
- ✅ Response formats match expected structure

**Recommendation**: Start with the smoke test, then proceed with full endpoint testing before deploying to production.
