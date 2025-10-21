# Organization & Sites Database Architecture Plan

**Feature**: Organization & Sites Database Enhancement  
**Date**: 2025-01-27  
**Status**: Planning Phase

---

## Overview

This plan addresses the critical database architecture issues for organizations, sites, users, and orders. The current system has several problems:

1. **Site creation not reflected in database** - Critical issue preventing site management
2. **Incomplete role-based access control** - Users can't properly access multiple sites within organizations
3. **Missing order-to-site relationships** - Orders aren't properly connected to sites
4. **Inconsistent user-organization relationships** - Users need proper multi-site access within organizations

---

## Current State Analysis

### Existing Models
- ✅ `Organization` - Basic organization entity
- ✅ `Site` - Physical locations within organizations  
- ✅ `User` - Django user model
- ✅ `Space` - Legacy space concept (needs migration)
- ⚠️ `ShoppingListRecipe` - Orders (needs site connection)
- ❌ **Missing**: User-Organization-Site relationship model
- ❌ **Missing**: Role-based permissions for multi-site access

### Current Issues
1. **Site Creation Bug**: Sites created in frontend not persisting to database
2. **Permission System**: Users can't access multiple sites within same organization
3. **Order Relationships**: Orders not connected to specific sites
4. **User Management**: No proper user-organization-site assignment system

---

## Database Architecture Design

### Core Relationships

```
Organization (1) ──→ (N) Site
     │                    │
     │                    │
     │                    │
User (N) ──────────────── (N) Site
     │                    │
     │                    │
     │                    │
Order (N) ──────────────── (1) Site
```

### New Models Required

#### 1. UserOrganizationSite (Junction Table)
```python
class UserOrganizationSite(models.Model):
    """Links users to specific sites within organizations with roles"""
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE, null=True, blank=True)
    role = models.CharField(max_length=50, choices=USER_ROLES)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    
    class Meta:
        unique_together = ['user', 'organization', 'site']
        indexes = [
            models.Index(fields=['user', 'organization']),
            models.Index(fields=['organization', 'site']),
        ]
```

#### 2. Enhanced Order Model
```python
class Order(models.Model):
    """Enhanced order model with proper site relationships"""
    # Existing ShoppingListRecipe fields...
    
    # New site relationship
    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name='orders')
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='orders')
    
    # Order workflow fields
    status = models.CharField(max_length=20, choices=ORDER_STATUS_CHOICES, default='draft')
    submitted_at = models.DateTimeField(null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='approved_orders')
```

### Role-Based Access Control

#### User Roles
```python
USER_ROLES = [
    ('organization_admin', 'Organization Administrator'),
    ('site_manager', 'Site Manager'),
    ('head_chef', 'Head Chef'),
    ('sous_chef', 'Sous Chef'),
    ('cook', 'Cook'),
    ('viewer', 'Viewer'),
]

ORDER_STATUS_CHOICES = [
    ('draft', 'Draft'),
    ('submitted', 'Submitted'),
    ('approved', 'Approved'),
    ('completed', 'Completed'),
    ('cancelled', 'Cancelled'),
]
```

#### Permission Matrix
| Role | Create Orders | Approve Orders | Manage Sites | Manage Users | View All Sites |
|------|---------------|----------------|--------------|--------------|----------------|
| Organization Admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| Site Manager | ✅ | ✅ | ✅ (own site) | ❌ | ✅ (org sites) |
| Head Chef | ✅ | ✅ | ❌ | ❌ | ✅ (org sites) |
| Sous Chef | ✅ | ❌ | ❌ | ❌ | ✅ (org sites) |
| Cook | ✅ | ❌ | ❌ | ❌ | ✅ (assigned sites) |
| Viewer | ❌ | ❌ | ❌ | ❌ | ✅ (assigned sites) |

---

## Implementation Phases

### Phase 1: Database Schema Updates (Week 1)
**Priority**: CRITICAL

#### 1.1 Create UserOrganizationSite Model
- Create junction table for user-organization-site relationships
- Add proper indexes and constraints
- Create migration script

#### 1.2 Enhance Order Model
- Add site and organization foreign keys to orders
- Add order workflow status fields
- Create migration to update existing orders

#### 1.3 Fix Site Creation Bug
- Debug and fix site creation API endpoint
- Ensure sites are properly saved to database
- Add validation for required fields

### Phase 2: Permission System (Week 2)
**Priority**: HIGH

#### 2.1 Create Permission Classes
- `IsOrganizationAdmin` - Full organization access
- `IsSiteManager` - Site management permissions
- `IsHeadChef` - Order approval permissions
- `CanAccessSite` - Site-specific access control

#### 2.2 Update API Endpoints
- Add permission checks to all organization/site endpoints
- Implement site-scoped data filtering
- Add user role validation

### Phase 3: User Management (Week 3)
**Priority**: HIGH

#### 3.1 User Assignment System
- Create user assignment to organizations and sites
- Implement role assignment workflow
- Add user invitation system

#### 3.2 Site Access Control
- Implement site-specific data filtering
- Add site switching functionality
- Create site access validation

### Phase 4: Order Management (Week 4)
**Priority**: MEDIUM

#### 4.1 Order-Site Relationships
- Connect existing orders to sites
- Update order creation workflow
- Add site-specific order filtering

#### 4.2 Order Workflow
- Implement order approval workflow
- Add role-based order permissions
- Create order status tracking

---

## Technical Implementation

### Database Migrations

#### Migration 1: UserOrganizationSite Model
```python
# Migration: 0001_create_user_organization_site.py
class Migration(migrations.Migration):
    dependencies = [
        ('cookbook', '0235_fix_supplier_account_relationships'),
    ]
    
    operations = [
        migrations.CreateModel(
            name='UserOrganizationSite',
            fields=[
                ('id', models.AutoField(primary_key=True)),
                ('role', models.CharField(max_length=50, choices=USER_ROLES)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(User, on_delete=models.CASCADE)),
                ('organization', models.ForeignKey(Organization, on_delete=models.CASCADE)),
                ('site', models.ForeignKey(Site, on_delete=models.CASCADE, null=True, blank=True)),
                ('created_by', models.ForeignKey(User, on_delete=models.SET_NULL, null=True)),
            ],
        ),
        migrations.AddIndex(
            model_name='userorganizationsite',
            index=models.Index(fields=['user', 'organization'], name='user_org_idx'),
        ),
    ]
```

#### Migration 2: Order Model Enhancement
```python
# Migration: 0002_enhance_order_model.py
class Migration(migrations.Migration):
    dependencies = [
        ('cookbook', '0001_create_user_organization_site'),
    ]
    
    operations = [
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='site',
            field=models.ForeignKey(Site, on_delete=models.CASCADE, null=True, blank=True, related_name='orders'),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='organization',
            field=models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True, related_name='orders'),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='status',
            field=models.CharField(max_length=20, choices=ORDER_STATUS_CHOICES, default='draft'),
        ),
    ]
```

### API Endpoints

#### Organization Management
```python
# GET /api/organizations/ - List user's organizations
# POST /api/organizations/ - Create organization
# GET /api/organizations/{id}/sites/ - List organization sites
# POST /api/organizations/{id}/users/ - Assign user to organization
```

#### Site Management
```python
# GET /api/sites/ - List accessible sites
# POST /api/sites/ - Create site
# GET /api/sites/{id}/users/ - List site users
# POST /api/sites/{id}/users/ - Assign user to site
```

#### Order Management
```python
# GET /api/orders/ - List site orders
# POST /api/orders/ - Create order
# PATCH /api/orders/{id}/status/ - Update order status
# GET /api/orders/{id}/approve/ - Approve order
```

---

## Success Criteria

### Functional Requirements
- ✅ Users can be assigned to multiple sites within organizations
- ✅ Role-based access control works correctly
- ✅ Site creation persists to database
- ✅ Orders are properly connected to sites
- ✅ Users can only access assigned sites

### Non-Functional Requirements
- ✅ Database queries are optimized with proper indexes
- ✅ API responses are filtered by user permissions
- ✅ Migration scripts handle existing data correctly
- ✅ System maintains backward compatibility

### Testing Requirements
- ✅ Unit tests for all new models
- ✅ Integration tests for permission system
- ✅ API endpoint tests for all new functionality
- ✅ Database migration tests

---

## Risk Assessment

### High Risk
- **Data Migration**: Existing orders need to be connected to sites
- **Permission System**: Complex role-based access control
- **Site Creation Bug**: Critical functionality not working

### Medium Risk
- **User Experience**: Site switching and assignment workflow
- **Performance**: Database queries with multiple joins

### Low Risk
- **API Changes**: Most changes are additive
- **Frontend Updates**: Minimal changes required

---

## Next Steps

1. **Immediate**: Fix site creation bug
2. **Week 1**: Implement database schema changes
3. **Week 2**: Create permission system
4. **Week 3**: Implement user management
5. **Week 4**: Connect orders to sites

This plan provides a comprehensive roadmap for fixing the organization and sites database architecture while maintaining system stability and user experience.
