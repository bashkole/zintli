# API Endpoint Naming Conventions

**Date**: 2025-01-27  
**Status**: Active  
**Purpose**: Standardize API endpoint naming across the Zintli platform

---

## Standard Convention

### Primary Rule: Use Plural Nouns for Collections

All collection endpoints use **plural nouns**:
- ✅ `/api/users` (not `/api/user`)
- ✅ `/api/organizations` (not `/api/organization`)
- ✅ `/api/locations` (not `/api/location`)
- ✅ `/api/recipes` (not `/api/recipe`)
- ✅ `/api/suppliers` (not `/api/supplier`)
- ✅ `/api/roles` (not `/api/role`)

### Resource Endpoints

Individual resource endpoints append the resource ID:
- `/api/users/{id}`
- `/api/organizations/{id}`
- `/api/locations/{id}`

---

## Legacy Endpoints (Deprecated)

The following endpoints are maintained for backward compatibility but should not be used in new code:

### Singular Endpoints (Deprecated)
- `/api/user` → Use `/api/users` instead
- `/api/organization` → Use `/api/organizations` instead
- `/api/recipe` → Use `/api/recipes` instead
- `/api/supplier` → Use `/api/suppliers` instead

**Deprecation Timeline**: 
- **Current**: Both plural and singular endpoints work
- **Phase 1** (Q2 2025): Add deprecation warnings to singular endpoints
- **Phase 2** (Q3 2025): Remove singular endpoints

### Legacy Aliases (Deprecated)
- `/api/space` → Use `/api/organizations` instead
- `/api/site` → Use `/api/locations` instead
- `/api/supermarket` → Use `/api/suppliers` instead

**Deprecation Timeline**:
- **Current**: Aliases work for Django compatibility
- **Phase 1** (Q2 2025): Document migration path
- **Phase 2** (Q4 2025): Remove aliases after Django migration complete

---

## Temporary Endpoints

The following endpoints are marked as TEMPORARY and may be removed:

- `/api/food` - Temporary until Django backend migration
- `/api/unit` - Temporary until Django backend migration
- `/api/supplier` - Temporary until Django backend migration
- `/api/supermarket` - Temporary until Django backend migration

**Status**: These endpoints will be evaluated during Django migration completion.

---

## Nested Resources

For nested resources, use the parent resource in the path:

- `/api/organizations/{orgId}/locations`
- `/api/organizations/{orgId}/users`
- `/api/locations/{locationId}/recipes`
- `/api/recipes/{recipeId}/ingredients`

---

## Action Endpoints

For actions on resources, use verb-based endpoints:

- `/api/users/{id}/activate`
- `/api/users/{id}/deactivate`
- `/api/recipes/{id}/approve`
- `/api/recipes/{id}/revert`

---

## Query Parameters

Use standard query parameters for filtering, pagination, and sorting:

- `?page=1&limit=25` - Pagination
- `?search=term` - Search
- `?sort=name&order=asc` - Sorting
- `?filter=active` - Filtering

---

## HTTP Methods

| Method | Usage | Example |
|--------|-------|---------|
| GET | Retrieve resources | `GET /api/users` |
| POST | Create resources | `POST /api/users` |
| PUT | Update entire resource | `PUT /api/users/{id}` |
| PATCH | Partial update | `PATCH /api/users/{id}` |
| DELETE | Delete resource | `DELETE /api/users/{id}` |

---

## Versioning

Current API version: **v1** (implicit)

Future versions will use URL versioning:
- `/api/v1/users`
- `/api/v2/users`

---

## Examples

### Correct Usage
```typescript
// List users
GET /api/users

// Get specific user
GET /api/users/{id}

// Create user
POST /api/users

// Update user
PUT /api/users/{id}

// Delete user
DELETE /api/users/{id}
```

### Incorrect Usage (Deprecated)
```typescript
// ❌ Don't use singular
GET /api/user

// ❌ Don't use legacy aliases
GET /api/space
GET /api/site
GET /api/supermarket
```

---

## Migration Guide

### For Frontend Developers

1. **Replace singular endpoints**:
   ```typescript
   // Before
   GET /api/user
   
   // After
   GET /api/users
   ```

2. **Replace legacy aliases**:
   ```typescript
   // Before
   GET /api/space
   GET /api/site
   
   // After
   GET /api/organizations
   GET /api/locations
   ```

3. **Update API client configurations**:
   - Update `mobile/src/config/api.ts`
   - Update `mobile/src/services/backend-api.ts`

---

## Enforcement

- **New endpoints**: Must follow plural convention
- **Code reviews**: Check for deprecated endpoint usage
- **Documentation**: All endpoints must be documented in Swagger/OpenAPI

---

## References

- Stack Redefinition: `docs/STACK-REDEFINITION.md`
- Architecture Audit: `docs/ARCHITECTURE-AUDIT-AND-PLAN.md`
- API Documentation: `http://localhost:3000/api-docs`
