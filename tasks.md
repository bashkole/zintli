# Organization & Sites Database Enhancement - Implementation Tasks

**Feature**: Organization & Sites Database Enhancement  
**Date**: 2025-01-27  
**Status**: Ready for Implementation

---

## Task Overview

This document provides detailed, actionable tasks for implementing the organization and sites database architecture. Each task is designed to be executed by a development agent with clear deliverables and acceptance criteria.

**Total Tasks**: 24  
**Estimated Duration**: 4 weeks  
**Priority**: CRITICAL

---

## Phase 1: Database Schema Updates (Week 1)

### T001: Fix Site Creation Bug - CRITICAL
**Priority**: CRITICAL | **Estimated Time**: 4 hours | **Dependencies**: None

#### Objective
Fix the critical issue where site creation in the frontend is not being reflected in the database.

#### Detailed Actions

##### T001.1: Debug Site Creation API
**File**: `zintli/cookbook/views/api.py` (SiteViewSet)

```python
# Current issue: Site creation not persisting
# Debug the perform_create method in SiteViewSet
def perform_create(self, serializer):
    # Add debugging logs
    print(f"Creating site with data: {serializer.validated_data}")
    site = serializer.save(created_by=self.request.user)
    print(f"Site created with ID: {site.id}")
    return site
```

##### T001.2: Verify Database Connection
**File**: `zintli/cookbook/models.py` (Site model)

```python
# Add database transaction logging
from django.db import transaction

class Site(models.Model):
    # ... existing fields ...
    
    def save(self, *args, **kwargs):
        with transaction.atomic():
            super().save(*args, **kwargs)
            print(f"Site {self.id} saved to database")
```

##### T001.3: Test Site Creation Flow
**File**: `zintli-mobile/app/create-site.tsx`

```typescript
// Add comprehensive error handling
const handleCreate = async () => {
  try {
    console.log('Creating site with data:', siteData);
    const response = await backendService.createSite(siteData);
    console.log('Site creation response:', response);
    
    if (response && response.id) {
      Alert.alert('Success', `Site "${siteName}" created with ID: ${response.id}`);
    } else {
      Alert.alert('Error', 'Site creation failed - no ID returned');
    }
  } catch (error) {
    console.error('Site creation error:', error);
    Alert.alert('Error', `Site creation failed: ${error.message}`);
  }
};
```

#### Acceptance Criteria
- ✅ Site creation API returns valid site ID
- ✅ Site appears in database after creation
- ✅ Frontend shows success message with site ID
- ✅ Site appears in sites list after creation

#### Deliverables
- Fixed site creation API endpoint
- Enhanced error handling in frontend
- Database transaction logging
- Test cases for site creation flow

---

### T002: Create UserOrganizationSite Model
**Priority**: HIGH | **Estimated Time**: 6 hours | **Dependencies**: T001

#### Objective
Create the junction table that links users to specific sites within organizations with proper roles.

#### Detailed Actions

##### T002.1: Create Model Definition
**File**: `zintli/cookbook/models.py`

```python
class UserOrganizationSite(models.Model):
    """
    Junction table linking users to organizations and sites with roles
    Enables multi-site access within organizations
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='organization_sites')
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='user_sites')
    site = models.ForeignKey(Site, on_delete=models.CASCADE, null=True, blank=True, related_name='user_assignments')
    
    # Role-based access control
    role = models.CharField(
        max_length=50,
        choices=[
            ('organization_admin', 'Organization Administrator'),
            ('site_manager', 'Site Manager'),
            ('head_chef', 'Head Chef'),
            ('sous_chef', 'Sous Chef'),
            ('cook', 'Cook'),
            ('viewer', 'Viewer'),
        ],
        default='viewer'
    )
    
    # Status and audit fields
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='created_user_assignments')
    
    def __str__(self):
        site_name = self.site.name if self.site else "All Sites"
        return f"{self.user.username} - {self.organization.name} - {site_name} ({self.role})"
    
    class Meta:
        unique_together = ['user', 'organization', 'site']
        indexes = [
            models.Index(fields=['user', 'organization']),
            models.Index(fields=['organization', 'site']),
            models.Index(fields=['user', 'role']),
        ]
```

##### T002.2: Create Migration
**File**: `zintli/cookbook/migrations/0236_create_user_organization_site.py`

```python
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [
        ('cookbook', '0235_fix_supplier_account_relationships'),
    ]
    
    operations = [
        migrations.CreateModel(
            name='UserOrganizationSite',
            fields=[
                ('id', models.AutoField(primary_key=True)),
                ('role', models.CharField(max_length=50, choices=[
                    ('organization_admin', 'Organization Administrator'),
                    ('site_manager', 'Site Manager'),
                    ('head_chef', 'Head Chef'),
                    ('sous_chef', 'Sous Chef'),
                    ('cook', 'Cook'),
                    ('viewer', 'Viewer'),
                ], default='viewer')),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='organization_sites', to='auth.user')),
                ('organization', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='user_sites', to='cookbook.organization')),
                ('site', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='user_assignments', to='cookbook.site')),
                ('created_by', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='created_user_assignments', to='auth.user')),
            ],
        ),
        migrations.AddIndex(
            model_name='userorganizationsite',
            index=models.Index(fields=['user', 'organization'], name='user_org_idx'),
        ),
        migrations.AddIndex(
            model_name='userorganizationsite',
            index=models.Index(fields=['organization', 'site'], name='org_site_idx'),
        ),
        migrations.AddIndex(
            model_name='userorganizationsite',
            index=models.Index(fields=['user', 'role'], name='user_role_idx'),
        ),
        migrations.AlterUniqueTogether(
            name='userorganizationsite',
            unique_together={('user', 'organization', 'site')},
        ),
    ]
```

##### T002.3: Create Serializer
**File**: `zintli/cookbook/serializers.py`

```python
class UserOrganizationSiteSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.username', read_only=True)
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    site_name = serializers.CharField(source='site.name', read_only=True)
    
    class Meta:
        model = UserOrganizationSite
        fields = [
            'id', 'user', 'user_name', 'organization', 'organization_name',
            'site', 'site_name', 'role', 'is_active', 'created_at', 'created_by'
        ]
        read_only_fields = ['id', 'created_at', 'created_by']
```

#### Acceptance Criteria
- ✅ UserOrganizationSite model created with proper relationships
- ✅ Migration script runs successfully
- ✅ Serializer handles all required fields
- ✅ Database constraints and indexes created

#### Deliverables
- UserOrganizationSite model definition
- Database migration script
- Model serializer
- Unit tests for model

---

### T003: Enhance Order Model with Site Relationships
**Priority**: HIGH | **Estimated Time**: 4 hours | **Dependencies**: T002

#### Objective
Connect orders (ShoppingListRecipe) to specific sites and organizations.

#### Detailed Actions

##### T003.1: Add Site and Organization Fields
**File**: `zintli/cookbook/models.py` (ShoppingListRecipe model)

```python
class ShoppingListRecipe(models.Model):
    # ... existing fields ...
    
    # New site and organization relationships
    site = models.ForeignKey(
        Site, 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='orders',
        help_text='Site where this order is placed'
    )
    organization = models.ForeignKey(
        Organization, 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='orders',
        help_text='Organization that owns this order'
    )
    
    # Order workflow fields
    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('submitted', 'Submitted'),
            ('approved', 'Approved'),
            ('completed', 'Completed'),
            ('cancelled', 'Cancelled'),
        ],
        default='draft',
        help_text='Current status of the order'
    )
    submitted_at = models.DateTimeField(null=True, blank=True, help_text='When order was submitted')
    approved_at = models.DateTimeField(null=True, blank=True, help_text='When order was approved')
    approved_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='approved_orders',
        help_text='User who approved this order'
    )
```

##### T003.2: Create Migration for Order Enhancement
**File**: `zintli/cookbook/migrations/0237_enhance_order_model.py`

```python
class Migration(migrations.Migration):
    dependencies = [
        ('cookbook', '0236_create_user_organization_site'),
    ]
    
    operations = [
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='site',
            field=models.ForeignKey(
                blank=True, 
                null=True, 
                on_delete=django.db.models.deletion.CASCADE, 
                related_name='orders', 
                to='cookbook.site'
            ),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='organization',
            field=models.ForeignKey(
                blank=True, 
                null=True, 
                on_delete=django.db.models.deletion.CASCADE, 
                related_name='orders', 
                to='cookbook.organization'
            ),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='status',
            field=models.CharField(
                choices=[
                    ('draft', 'Draft'),
                    ('submitted', 'Submitted'),
                    ('approved', 'Approved'),
                    ('completed', 'Completed'),
                    ('cancelled', 'Cancelled'),
                ],
                default='draft',
                help_text='Current status of the order',
                max_length=20
            ),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='submitted_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='approved_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='shoppinglistrecipe',
            name='approved_by',
            field=models.ForeignKey(
                blank=True, 
                null=True, 
                on_delete=django.db.models.deletion.SET_NULL, 
                related_name='approved_orders', 
                to='auth.user'
            ),
        ),
    ]
```

##### T003.3: Update Order Serializer
**File**: `zintli/cookbook/serializers.py`

```python
class ShoppingListRecipeSerializer(serializers.ModelSerializer):
    site_name = serializers.CharField(source='site.name', read_only=True)
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    approved_by_name = serializers.CharField(source='approved_by.username', read_only=True)
    
    class Meta:
        model = ShoppingListRecipe
        fields = [
            # ... existing fields ...
            'site', 'site_name', 'organization', 'organization_name',
            'status', 'submitted_at', 'approved_at', 'approved_by', 'approved_by_name'
        ]
```

#### Acceptance Criteria
- ✅ Orders have site and organization foreign keys
- ✅ Order workflow status fields added
- ✅ Migration script runs successfully
- ✅ Serializer includes new fields

#### Deliverables
- Enhanced ShoppingListRecipe model
- Database migration script
- Updated order serializer
- Model validation tests

---

## Phase 2: Permission System (Week 2)

### T004: Create Permission Classes
**Priority**: HIGH | **Estimated Time**: 6 hours | **Dependencies**: T003

#### Objective
Implement role-based permission classes for multi-site access control.

#### Detailed Actions

##### T004.1: Create Base Permission Classes
**File**: `zintli/cookbook/permissions.py`

```python
from rest_framework import permissions
from django.contrib.auth.models import User
from .models import UserOrganizationSite, Organization, Site

class IsOrganizationAdmin(permissions.BasePermission):
    """Permission for Organization Administrator role"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        
        # Check if user has organization admin role
        return UserOrganizationSite.objects.filter(
            user=request.user,
            role='organization_admin',
            is_active=True
        ).exists()
    
    def has_object_permission(self, request, view, obj):
        # Organization admins can access all objects in their organizations
        if hasattr(obj, 'organization'):
            return UserOrganizationSite.objects.filter(
                user=request.user,
                organization=obj.organization,
                role='organization_admin',
                is_active=True
            ).exists()
        return False

class IsSiteManager(permissions.BasePermission):
    """Permission for Site Manager role"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        
        return UserOrganizationSite.objects.filter(
            user=request.user,
            role__in=['organization_admin', 'site_manager'],
            is_active=True
        ).exists()
    
    def has_object_permission(self, request, view, obj):
        if hasattr(obj, 'site'):
            return UserOrganizationSite.objects.filter(
                user=request.user,
                site=obj.site,
                role__in=['organization_admin', 'site_manager'],
                is_active=True
            ).exists()
        return False

class CanAccessSite(permissions.BasePermission):
    """Permission to access specific site data"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        
        # Get site from request
        site_id = request.query_params.get('site') or request.data.get('site')
        if not site_id:
            return True  # Allow if no specific site requested
        
        return UserOrganizationSite.objects.filter(
            user=request.user,
            site_id=site_id,
            is_active=True
        ).exists()
    
    def has_object_permission(self, request, view, obj):
        if hasattr(obj, 'site'):
            return UserOrganizationSite.objects.filter(
                user=request.user,
                site=obj.site,
                is_active=True
            ).exists()
        return True

class CanApproveOrders(permissions.BasePermission):
    """Permission to approve orders"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        
        return UserOrganizationSite.objects.filter(
            user=request.user,
            role__in=['organization_admin', 'site_manager', 'head_chef'],
            is_active=True
        ).exists()
```

##### T004.2: Create Permission Helper Functions
**File**: `zintli/cookbook/helper/permission_helper.py`

```python
def get_user_accessible_sites(user):
    """Get all sites accessible to a user"""
    return Site.objects.filter(
        user_assignments__user=user,
        user_assignments__is_active=True
    ).distinct()

def get_user_organizations(user):
    """Get all organizations accessible to a user"""
    return Organization.objects.filter(
        user_sites__user=user,
        user_sites__is_active=True
    ).distinct()

def can_user_access_site(user, site):
    """Check if user can access specific site"""
    return UserOrganizationSite.objects.filter(
        user=user,
        site=site,
        is_active=True
    ).exists()

def get_user_role_in_organization(user, organization):
    """Get user's role in specific organization"""
    assignment = UserOrganizationSite.objects.filter(
        user=user,
        organization=organization,
        is_active=True
    ).first()
    return assignment.role if assignment else None

def can_user_approve_orders(user, site=None):
    """Check if user can approve orders"""
    queryset = UserOrganizationSite.objects.filter(
        user=user,
        role__in=['organization_admin', 'site_manager', 'head_chef'],
        is_active=True
    )
    
    if site:
        queryset = queryset.filter(site=site)
    
    return queryset.exists()
```

#### Acceptance Criteria
- ✅ Permission classes created for all roles
- ✅ Helper functions for permission checking
- ✅ Site-specific access control works
- ✅ Role-based order approval permissions

#### Deliverables
- Permission classes for all user roles
- Helper functions for permission checking
- Unit tests for permission system
- Documentation for permission usage

---

### T005: Update API Endpoints with Permissions
**Priority**: HIGH | **Estimated Time**: 8 hours | **Dependencies**: T004

#### Objective
Apply permission classes to all organization and site API endpoints.

#### Detailed Actions

##### T005.1: Update Organization API
**File**: `zintli/cookbook/views/api.py`

```python
class OrganizationViewSet(LoggingMixin, viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsAuthenticated, IsOrganizationAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    search_fields = ['name']
    
    def get_queryset(self):
        # Filter organizations accessible to user
        return Organization.objects.filter(
            user_sites__user=self.request.user,
            user_sites__is_active=True
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['get'])
    def sites(self, request, pk=None):
        """Get all sites in this organization"""
        organization = self.get_object()
        sites = Site.objects.filter(
            organization=organization,
            user_assignments__user=request.user,
            user_assignments__is_active=True
        ).distinct()
        serializer = SiteSerializer(sites, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def users(self, request, pk=None):
        """Get all users in this organization"""
        organization = self.get_object()
        users = User.objects.filter(
            organization_sites__organization=organization,
            organization_sites__is_active=True
        ).distinct()
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)
```

##### T005.2: Update Site API
**File**: `zintli/cookbook/views/api.py`

```python
class SiteViewSet(LoggingMixin, viewsets.ModelViewSet):
    queryset = Site.objects.all()
    serializer_class = SiteSerializer
    permission_classes = [IsAuthenticated, CanAccessSite]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['organization', 'is_active']
    search_fields = ['name', 'address']
    
    def get_queryset(self):
        # Filter sites accessible to user
        return Site.objects.filter(
            user_assignments__user=self.request.user,
            user_assignments__is_active=True
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['get'])
    def users(self, request, pk=None):
        """Get all users assigned to this site"""
        site = self.get_object()
        users = User.objects.filter(
            organization_sites__site=site,
            organization_sites__is_active=True
        ).distinct()
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def orders(self, request, pk=None):
        """Get all orders for this site"""
        site = self.get_object()
        orders = ShoppingListRecipe.objects.filter(site=site)
        serializer = ShoppingListRecipeSerializer(orders, many=True)
        return Response(serializer.data)
```

##### T005.3: Update Order API
**File**: `zintli/cookbook/views/api.py`

```python
class OrderViewSet(LoggingMixin, viewsets.ModelViewSet):
    queryset = ShoppingListRecipe.objects.all()
    serializer_class = ShoppingListRecipeSerializer
    permission_classes = [IsAuthenticated, CanAccessSite]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['site', 'organization', 'status']
    search_fields = ['name']
    
    def get_queryset(self):
        # Filter orders accessible to user
        return ShoppingListRecipe.objects.filter(
            site__user_assignments__user=self.request.user,
            site__user_assignments__is_active=True
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, CanApproveOrders])
    def approve(self, request, pk=None):
        """Approve an order"""
        order = self.get_object()
        order.status = 'approved'
        order.approved_at = timezone.now()
        order.approved_by = request.user
        order.save()
        
        serializer = self.get_serializer(order)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        """Submit an order for approval"""
        order = self.get_object()
        order.status = 'submitted'
        order.submitted_at = timezone.now()
        order.save()
        
        serializer = self.get_serializer(order)
        return Response(serializer.data)
```

#### Acceptance Criteria
- ✅ All API endpoints have proper permission checks
- ✅ Users can only access assigned sites
- ✅ Order approval requires proper permissions
- ✅ Site filtering works correctly

#### Deliverables
- Updated API endpoints with permissions
- Order workflow endpoints
- Permission-based data filtering
- API documentation updates

---

## Phase 3: User Management (Week 3)

### T006: Create User Assignment System
**Priority**: HIGH | **Estimated Time**: 8 hours | **Dependencies**: T005

#### Objective
Implement user assignment to organizations and sites with role management.

#### Detailed Actions

##### T006.1: Create User Assignment API
**File**: `zintli/cookbook/views/api.py`

```python
class UserOrganizationSiteViewSet(LoggingMixin, viewsets.ModelViewSet):
    queryset = UserOrganizationSite.objects.all()
    serializer_class = UserOrganizationSiteSerializer
    permission_classes = [IsAuthenticated, IsOrganizationAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['organization', 'site', 'role', 'is_active']
    search_fields = ['user__username', 'user__first_name', 'user__last_name']
    
    def get_queryset(self):
        # Filter assignments accessible to user
        return UserOrganizationSite.objects.filter(
            organization__user_sites__user=self.request.user,
            organization__user_sites__is_active=True
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        """Activate user assignment"""
        assignment = self.get_object()
        assignment.is_active = True
        assignment.save()
        return Response({'status': 'activated'})
    
    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        """Deactivate user assignment"""
        assignment = self.get_object()
        assignment.is_active = False
        assignment.save()
        return Response({'status': 'deactivated'})
```

##### T006.2: Create User Invitation System
**File**: `zintli/cookbook/views/api.py`

```python
class UserInvitationViewSet(LoggingMixin, viewsets.ViewSet):
    permission_classes = [IsAuthenticated, IsOrganizationAdmin]
    
    @action(detail=False, methods=['post'])
    def invite_user(self, request):
        """Invite user to organization/site"""
        email = request.data.get('email')
        organization_id = request.data.get('organization')
        site_id = request.data.get('site')
        role = request.data.get('role', 'viewer')
        
        # Create or get user
        user, created = User.objects.get_or_create(
            email=email,
            defaults={'username': email, 'is_active': True}
        )
        
        # Create assignment
        assignment = UserOrganizationSite.objects.create(
            user=user,
            organization_id=organization_id,
            site_id=site_id,
            role=role,
            created_by=request.user
        )
        
        return Response({
            'user_id': user.id,
            'assignment_id': assignment.id,
            'created': created
        })
    
    @action(detail=False, methods=['get'])
    def pending_invitations(self, request):
        """Get pending user invitations"""
        invitations = UserOrganizationSite.objects.filter(
            organization__user_sites__user=request.user,
            is_active=False
        )
        serializer = UserOrganizationSiteSerializer(invitations, many=True)
        return Response(serializer.data)
```

##### T006.3: Create User Management Frontend
**File**: `zintli-mobile/app/user-management.tsx`

```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { backendService } from '../src/services/backend-api';

interface UserAssignment {
  id: number;
  user: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  };
  organization: {
    id: number;
    name: string;
  };
  site?: {
    id: number;
    name: string;
  };
  role: string;
  is_active: boolean;
}

export default function UserManagementScreen() {
  const [assignments, setAssignments] = useState<UserAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAssignments = async () => {
    try {
      const data = await backendService.getUserAssignments();
      setAssignments(data);
    } catch (error) {
      console.error('Failed to load user assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (assignmentId: number, isActive: boolean) => {
    try {
      if (isActive) {
        await backendService.deactivateUserAssignment(assignmentId);
      } else {
        await backendService.activateUserAssignment(assignmentId);
      }
      loadAssignments(); // Reload data
    } catch (error) {
      console.error('Failed to toggle user assignment:', error);
    }
  };

  const renderAssignment = ({ item }: { item: UserAssignment }) => (
    <View style={styles.assignmentItem}>
      <Text style={styles.userName}>
        {item.user.first_name} {item.user.last_name}
      </Text>
      <Text style={styles.organizationName}>
        {item.organization.name}
      </Text>
      {item.site && (
        <Text style={styles.siteName}>
          Site: {item.site.name}
        </Text>
      )}
      <Text style={styles.role}>
        Role: {item.role.replace('_', ' ').toUpperCase()}
      </Text>
      <TouchableOpacity
        style={[styles.toggleButton, item.is_active ? styles.activeButton : styles.inactiveButton]}
        onPress={() => handleToggleActive(item.id, item.is_active)}
      >
        <Text style={styles.toggleButtonText}>
          {item.is_active ? 'Deactivate' : 'Activate'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  useEffect(() => {
    loadAssignments();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>User Management</Text>
      <FlatList
        data={assignments}
        renderItem={renderAssignment}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadAssignments}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  assignmentItem: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  organizationName: {
    fontSize: 16,
    color: '#666',
  },
  siteName: {
    fontSize: 14,
    color: '#888',
  },
  role: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  toggleButton: {
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  activeButton: {
    backgroundColor: '#ff4444',
  },
  inactiveButton: {
    backgroundColor: '#44ff44',
  },
  toggleButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
```

#### Acceptance Criteria
- ✅ User assignment API endpoints work
- ✅ User invitation system functions
- ✅ Frontend can manage user assignments
- ✅ Role assignment works correctly

#### Deliverables
- User assignment API endpoints
- User invitation system
- User management frontend
- Assignment management tests

---

### T007: Implement Site Access Control
**Priority**: HIGH | **Estimated Time**: 6 hours | **Dependencies**: T006

#### Objective
Implement site-specific data filtering and site switching functionality.

#### Detailed Actions

##### T007.1: Create Site Context Provider
**File**: `zintli-mobile/src/contexts/SiteContext.tsx`

```typescript
import React, { createContext, useContext, useState, useEffect } from 'react';
import { backendService } from '../services/backend-api';

interface Site {
  id: number;
  name: string;
  organization: {
    id: number;
    name: string;
  };
  address: string;
  country: string;
  region: string;
}

interface SiteContextType {
  currentSite: Site | null;
  accessibleSites: Site[];
  switchSite: (site: Site) => void;
  loadSites: () => Promise<void>;
  loading: boolean;
}

const SiteContext = createContext<SiteContextType | undefined>(undefined);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentSite, setCurrentSite] = useState<Site | null>(null);
  const [accessibleSites, setAccessibleSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSites = async () => {
    try {
      setLoading(true);
      const sites = await backendService.getAccessibleSites();
      setAccessibleSites(sites);
      
      // Set current site to first accessible site if none selected
      if (!currentSite && sites.length > 0) {
        setCurrentSite(sites[0]);
      }
    } catch (error) {
      console.error('Failed to load sites:', error);
    } finally {
      setLoading(false);
    }
  };

  const switchSite = (site: Site) => {
    setCurrentSite(site);
    // Store in AsyncStorage for persistence
    AsyncStorage.setItem('currentSite', JSON.stringify(site));
  };

  useEffect(() => {
    loadSites();
    
    // Load persisted site
    AsyncStorage.getItem('currentSite').then((storedSite) => {
      if (storedSite) {
        setCurrentSite(JSON.parse(storedSite));
      }
    });
  }, []);

  return (
    <SiteContext.Provider value={{
      currentSite,
      accessibleSites,
      switchSite,
      loadSites,
      loading
    }}>
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const context = useContext(SiteContext);
  if (context === undefined) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
};
```

##### T007.2: Create Site Switching Component
**File**: `zintli-mobile/app/components/SiteSwitcher.tsx`

```typescript
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { useSite } from '../../src/contexts/SiteContext';

export default function SiteSwitcher() {
  const { currentSite, accessibleSites, switchSite } = useSite();
  const [modalVisible, setModalVisible] = useState(false);

  const handleSiteSelect = (site: any) => {
    switchSite(site);
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.currentSiteButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.currentSiteText}>
          {currentSite ? currentSite.name : 'Select Site'}
        </Text>
        <Text style={styles.organizationText}>
          {currentSite ? currentSite.organization.name : ''}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Switch Site</Text>
            <FlatList
              data={accessibleSites}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.siteItem,
                    currentSite?.id === item.id && styles.selectedSite
                  ]}
                  onPress={() => handleSiteSelect(item)}
                >
                  <Text style={styles.siteName}>{item.name}</Text>
                  <Text style={styles.siteOrganization}>{item.organization.name}</Text>
                  <Text style={styles.siteLocation}>
                    {item.address}, {item.country}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  currentSiteButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
  },
  currentSiteText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  organizationText: {
    color: 'white',
    fontSize: 14,
    opacity: 0.8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  siteItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedSite: {
    backgroundColor: '#E3F2FD',
  },
  siteName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  siteOrganization: {
    fontSize: 14,
    color: '#666',
  },
  siteLocation: {
    fontSize: 12,
    color: '#888',
  },
  closeButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  closeButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
```

##### T007.3: Update API Service for Site Filtering
**File**: `zintli-mobile/src/services/backend-api.ts`

```typescript
// Add site filtering to existing methods
export const getOrders = async (siteId?: number) => {
  const token = await AsyncStorage.getItem('authToken');
  const params = siteId ? `?site=${siteId}` : '';
  
  const response = await fetch(`${API_BASE_URL}/api/orders/${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch orders');
  }
  
  return response.json();
};

export const getAccessibleSites = async () => {
  const token = await AsyncStorage.getItem('authToken');
  
  const response = await fetch(`${API_BASE_URL}/api/sites/`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch sites');
  }
  
  return response.json();
};

export const getUserAssignments = async () => {
  const token = await AsyncStorage.getItem('authToken');
  
  const response = await fetch(`${API_BASE_URL}/api/user-assignments/`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch user assignments');
  }
  
  return response.json();
};
```

#### Acceptance Criteria
- ✅ Site context provider works correctly
- ✅ Site switching functionality implemented
- ✅ API service includes site filtering
- ✅ Site access control enforced

#### Deliverables
- Site context provider
- Site switching component
- Updated API service
- Site access control tests

---

## Phase 4: Order Management (Week 4)

### T008: Connect Orders to Sites
**Priority**: MEDIUM | **Estimated Time**: 6 hours | **Dependencies**: T007

#### Objective
Connect existing orders to sites and implement site-specific order filtering.

#### Detailed Actions

##### T008.1: Create Order-Site Migration Script
**File**: `zintli/cookbook/management/commands/migrate_orders_to_sites.py`

```python
from django.core.management.base import BaseCommand
from django.db import transaction
from cookbook.models import ShoppingListRecipe, Site, Organization, User

class Command(BaseCommand):
    help = 'Migrate existing orders to sites'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be migrated without making changes',
        )
    
    def handle(self, *args, **options):
        dry_run = options['dry_run']
        
        if dry_run:
            self.stdout.write('DRY RUN - No changes will be made')
        
        # Get orders without site assignment
        orders_without_site = ShoppingListRecipe.objects.filter(site__isnull=True)
        
        self.stdout.write(f'Found {orders_without_site.count()} orders without site assignment')
        
        # Get default site for each organization
        default_sites = {}
        for org in Organization.objects.all():
            default_site = Site.objects.filter(organization=org).first()
            if default_site:
                default_sites[org.id] = default_site
        
        migrated_count = 0
        
        with transaction.atomic():
            for order in orders_without_site:
                # Try to find site from user's space
                if hasattr(order, 'space') and order.space:
                    # Find site in same organization as space
                    site = Site.objects.filter(
                        organization=order.space.organization,
                        space=order.space
                    ).first()
                    
                    if site:
                        if not dry_run:
                            order.site = site
                            order.organization = site.organization
                            order.save()
                        migrated_count += 1
                        self.stdout.write(f'Migrated order {order.id} to site {site.name}')
                        continue
                
                # Fallback to default site for organization
                if order.space and order.space.organization_id in default_sites:
                    site = default_sites[order.space.organization_id]
                    if not dry_run:
                        order.site = site
                        order.organization = site.organization
                        order.save()
                    migrated_count += 1
                    self.stdout.write(f'Migrated order {order.id} to default site {site.name}')
                else:
                    self.stdout.write(f'Could not migrate order {order.id} - no suitable site found')
        
        self.stdout.write(f'Migration complete: {migrated_count} orders migrated')
```

##### T008.2: Update Order Creation Workflow
**File**: `zintli/cookbook/views/api.py`

```python
class OrderViewSet(LoggingMixin, viewsets.ModelViewSet):
    # ... existing code ...
    
    def perform_create(self, serializer):
        # Get current site from request
        current_site = getattr(self.request, 'current_site', None)
        
        if not current_site:
            raise ValidationError('No site selected for order creation')
        
        # Set site and organization
        serializer.save(
            site=current_site,
            organization=current_site.organization,
            created_by=self.request.user
        )
    
    def get_queryset(self):
        # Filter orders by current site
        current_site = getattr(self.request, 'current_site', None)
        
        if current_site:
            return ShoppingListRecipe.objects.filter(site=current_site)
        else:
            # Fallback to user's accessible sites
            return ShoppingListRecipe.objects.filter(
                site__user_assignments__user=self.request.user,
                site__user_assignments__is_active=True
            ).distinct()
```

##### T008.3: Create Site-Specific Order Frontend
**File**: `zintli-mobile/app/orders.tsx`

```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useSite } from '../src/contexts/SiteContext';
import { backendService } from '../src/services/backend-api';

interface Order {
  id: number;
  name: string;
  status: string;
  site: {
    id: number;
    name: string;
  };
  organization: {
    id: number;
    name: string;
  };
  created_at: string;
  total: number;
}

export default function OrdersScreen() {
  const { currentSite } = useSite();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const siteOrders = await backendService.getOrders(currentSite?.id);
      setOrders(siteOrders);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOrderAction = async (orderId: number, action: string) => {
    try {
      if (action === 'submit') {
        await backendService.submitOrder(orderId);
      } else if (action === 'approve') {
        await backendService.approveOrder(orderId);
      }
      loadOrders(); // Reload orders
    } catch (error) {
      console.error(`Failed to ${action} order:`, error);
    }
  };

  const renderOrder = ({ item }: { item: Order }) => (
    <View style={styles.orderItem}>
      <Text style={styles.orderName}>{item.name}</Text>
      <Text style={styles.orderStatus}>
        Status: {item.status.toUpperCase()}
      </Text>
      <Text style={styles.orderTotal}>
        Total: €{item.total.toFixed(2)}
      </Text>
      <Text style={styles.orderDate}>
        Created: {new Date(item.created_at).toLocaleDateString()}
      </Text>
      
      {item.status === 'draft' && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleOrderAction(item.id, 'submit')}
        >
          <Text style={styles.actionButtonText}>Submit for Approval</Text>
        </TouchableOpacity>
      )}
      
      {item.status === 'submitted' && (
        <TouchableOpacity
          style={[styles.actionButton, styles.approveButton]}
          onPress={() => handleOrderAction(item.id, 'approve')}
        >
          <Text style={styles.actionButtonText}>Approve Order</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  useEffect(() => {
    if (currentSite) {
      loadOrders();
    }
  }, [currentSite]);

  if (!currentSite) {
    return (
      <View style={styles.container}>
        <Text style={styles.noSiteText}>Please select a site to view orders</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Orders - {currentSite.name}</Text>
      <FlatList
        data={orders}
        renderItem={renderOrder}
        keyExtractor={(item) => item.id.toString()}
        refreshing={loading}
        onRefresh={loadOrders}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  noSiteText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#666',
  },
  orderItem: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
  },
  orderName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  orderStatus: {
    fontSize: 14,
    color: '#666',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  orderDate: {
    fontSize: 12,
    color: '#888',
  },
  actionButton: {
    backgroundColor: '#007AFF',
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  approveButton: {
    backgroundColor: '#34C759',
  },
  actionButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
```

#### Acceptance Criteria
- ✅ Existing orders migrated to sites
- ✅ Order creation requires site selection
- ✅ Orders filtered by current site
- ✅ Site-specific order management works

#### Deliverables
- Order migration script
- Updated order creation workflow
- Site-specific order frontend
- Order management tests

---

### T009: Implement Order Workflow
**Priority**: MEDIUM | **Estimated Time**: 8 hours | **Dependencies**: T008

#### Objective
Implement complete order approval workflow with role-based permissions.

#### Detailed Actions

##### T009.1: Create Order Workflow Service
**File**: `zintli/cookbook/services/order_workflow.py`

```python
from django.utils import timezone
from django.db import transaction
from .models import ShoppingListRecipe, UserOrganizationSite
from .permissions import can_user_approve_orders

class OrderWorkflowService:
    """Service for managing order workflow transitions"""
    
    VALID_TRANSITIONS = {
        'draft': ['submitted', 'cancelled'],
        'submitted': ['approved', 'rejected', 'cancelled'],
        'approved': ['completed', 'cancelled'],
        'completed': [],  # Terminal state
        'cancelled': [],  # Terminal state
        'rejected': ['draft', 'cancelled'],  # Can be revised
    }
    
    @staticmethod
    def can_transition_to(current_status: str, new_status: str) -> bool:
        """Check if status transition is valid"""
        return new_status in OrderWorkflowService.VALID_TRANSITIONS.get(current_status, [])
    
    @staticmethod
    def submit_order(order: ShoppingListRecipe, user) -> bool:
        """Submit order for approval"""
        if not OrderWorkflowService.can_transition_to(order.status, 'submitted'):
            return False
        
        with transaction.atomic():
            order.status = 'submitted'
            order.submitted_at = timezone.now()
            order.save()
        
        return True
    
    @staticmethod
    def approve_order(order: ShoppingListRecipe, user) -> bool:
        """Approve order"""
        if not OrderWorkflowService.can_transition_to(order.status, 'approved'):
            return False
        
        if not can_user_approve_orders(user, order.site):
            return False
        
        with transaction.atomic():
            order.status = 'approved'
            order.approved_at = timezone.now()
            order.approved_by = user
            order.save()
        
        return True
    
    @staticmethod
    def reject_order(order: ShoppingListRecipe, user, reason: str = None) -> bool:
        """Reject order"""
        if not OrderWorkflowService.can_transition_to(order.status, 'rejected'):
            return False
        
        if not can_user_approve_orders(user, order.site):
            return False
        
        with transaction.atomic():
            order.status = 'rejected'
            order.rejected_at = timezone.now()
            order.rejected_by = user
            order.rejected_reason = reason
            order.save()
        
        return True
    
    @staticmethod
    def complete_order(order: ShoppingListRecipe, user) -> bool:
        """Mark order as completed"""
        if not OrderWorkflowService.can_transition_to(order.status, 'completed'):
            return False
        
        with transaction.atomic():
            order.status = 'completed'
            order.completed_at = timezone.now()
            order.completed_by = user
            order.save()
        
        return True
    
    @staticmethod
    def cancel_order(order: ShoppingListRecipe, user, reason: str = None) -> bool:
        """Cancel order"""
        if not OrderWorkflowService.can_transition_to(order.status, 'cancelled'):
            return False
        
        with transaction.atomic():
            order.status = 'cancelled'
            order.cancelled_at = timezone.now()
            order.cancelled_by = user
            order.cancelled_reason = reason
            order.save()
        
        return True
```

##### T009.2: Create Order Workflow API Endpoints
**File**: `zintli/cookbook/views/api.py`

```python
from .services.order_workflow import OrderWorkflowService

class OrderWorkflowViewSet(LoggingMixin, viewsets.ViewSet):
    permission_classes = [IsAuthenticated]
    
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        """Submit order for approval"""
        order = ShoppingListRecipe.objects.get(pk=pk)
        
        if OrderWorkflowService.submit_order(order, request.user):
            serializer = ShoppingListRecipeSerializer(order)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Cannot submit order in current status'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, CanApproveOrders])
    def approve(self, request, pk=None):
        """Approve order"""
        order = ShoppingListRecipe.objects.get(pk=pk)
        
        if OrderWorkflowService.approve_order(order, request.user):
            serializer = ShoppingListRecipeSerializer(order)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Cannot approve order'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, CanApproveOrders])
    def reject(self, request, pk=None):
        """Reject order"""
        order = ShoppingListRecipe.objects.get(pk=pk)
        reason = request.data.get('reason', '')
        
        if OrderWorkflowService.reject_order(order, request.user, reason):
            serializer = ShoppingListRecipeSerializer(order)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Cannot reject order'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Complete order"""
        order = ShoppingListRecipe.objects.get(pk=pk)
        
        if OrderWorkflowService.complete_order(order, request.user):
            serializer = ShoppingListRecipeSerializer(order)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Cannot complete order'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel order"""
        order = ShoppingListRecipe.objects.get(pk=pk)
        reason = request.data.get('reason', '')
        
        if OrderWorkflowService.cancel_order(order, request.user, reason):
            serializer = ShoppingListRecipeSerializer(order)
            return Response(serializer.data)
        else:
            return Response(
                {'error': 'Cannot cancel order'},
                status=status.HTTP_400_BAD_REQUEST
            )
```

##### T009.3: Create Order Workflow Frontend
**File**: `zintli-mobile/app/components/OrderWorkflow.tsx`

```typescript
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { backendService } from '../../src/services/backend-api';

interface OrderWorkflowProps {
  order: {
    id: number;
    status: string;
    name: string;
  };
  onStatusChange: () => void;
}

export default function OrderWorkflow({ order, onStatusChange }: OrderWorkflowProps) {
  const [loading, setLoading] = useState(false);

  const handleWorkflowAction = async (action: string, reason?: string) => {
    try {
      setLoading(true);
      
      switch (action) {
        case 'submit':
          await backendService.submitOrder(order.id);
          break;
        case 'approve':
          await backendService.approveOrder(order.id);
          break;
        case 'reject':
          if (!reason) {
            Alert.prompt(
              'Rejection Reason',
              'Please provide a reason for rejecting this order:',
              (text) => {
                if (text) {
                  handleWorkflowAction('reject', text);
                }
              }
            );
            return;
          }
          await backendService.rejectOrder(order.id, reason);
          break;
        case 'complete':
          await backendService.completeOrder(order.id);
          break;
        case 'cancel':
          if (!reason) {
            Alert.prompt(
              'Cancellation Reason',
              'Please provide a reason for cancelling this order:',
              (text) => {
                if (text) {
                  handleWorkflowAction('cancel', text);
                }
              }
            );
            return;
          }
          await backendService.cancelOrder(order.id, reason);
          break;
      }
      
      onStatusChange();
    } catch (error) {
      console.error(`Failed to ${action} order:`, error);
      Alert.alert('Error', `Failed to ${action} order: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getAvailableActions = () => {
    switch (order.status) {
      case 'draft':
        return [
          { action: 'submit', label: 'Submit for Approval', color: '#007AFF' },
          { action: 'cancel', label: 'Cancel Order', color: '#FF3B30' },
        ];
      case 'submitted':
        return [
          { action: 'approve', label: 'Approve Order', color: '#34C759' },
          { action: 'reject', label: 'Reject Order', color: '#FF3B30' },
        ];
      case 'approved':
        return [
          { action: 'complete', label: 'Mark as Completed', color: '#34C759' },
          { action: 'cancel', label: 'Cancel Order', color: '#FF3B30' },
        ];
      case 'rejected':
        return [
          { action: 'submit', label: 'Resubmit for Approval', color: '#007AFF' },
          { action: 'cancel', label: 'Cancel Order', color: '#FF3B30' },
        ];
      default:
        return [];
    }
  };

  const availableActions = getAvailableActions();

  if (availableActions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>
          Status: {order.status.toUpperCase()}
        </Text>
        <Text style={styles.noActionsText}>
          No actions available for this order status
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.statusText}>
        Status: {order.status.toUpperCase()}
      </Text>
      <View style={styles.actionsContainer}>
        {availableActions.map((action) => (
          <TouchableOpacity
            key={action.action}
            style={[styles.actionButton, { backgroundColor: action.color }]}
            onPress={() => handleWorkflowAction(action.action)}
            disabled={loading}
          >
            <Text style={styles.actionButtonText}>
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginTop: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  noActionsText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 4,
    minWidth: 120,
  },
  actionButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
```

#### Acceptance Criteria
- ✅ Order workflow service handles all transitions
- ✅ Workflow API endpoints work correctly
- ✅ Frontend shows appropriate actions for each status
- ✅ Role-based permissions enforced

#### Deliverables
- Order workflow service
- Workflow API endpoints
- Order workflow frontend component
- Workflow transition tests

---

## Testing & Validation

### T010: Create Comprehensive Test Suite
**Priority**: HIGH | **Estimated Time**: 8 hours | **Dependencies**: T009

#### Objective
Create comprehensive test suite for all new functionality.

#### Detailed Actions

##### T010.1: Model Tests
**File**: `zintli/cookbook/tests/test_models.py`

```python
from django.test import TestCase
from django.contrib.auth.models import User
from cookbook.models import Organization, Site, UserOrganizationSite, ShoppingListRecipe

class UserOrganizationSiteModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('testuser', 'test@example.com', 'password')
        self.org = Organization.objects.create(name='Test Org', created_by=self.user)
        self.site = Site.objects.create(
            name='Test Site',
            organization=self.org,
            country='US',
            created_by=self.user
        )
    
    def test_user_assignment_creation(self):
        assignment = UserOrganizationSite.objects.create(
            user=self.user,
            organization=self.org,
            site=self.site,
            role='site_manager'
        )
        
        self.assertEqual(assignment.user, self.user)
        self.assertEqual(assignment.organization, self.org)
        self.assertEqual(assignment.site, self.site)
        self.assertEqual(assignment.role, 'site_manager')
        self.assertTrue(assignment.is_active)
    
    def test_unique_constraint(self):
        UserOrganizationSite.objects.create(
            user=self.user,
            organization=self.org,
            site=self.site,
            role='site_manager'
        )
        
        # Should not be able to create duplicate
        with self.assertRaises(Exception):
            UserOrganizationSite.objects.create(
                user=self.user,
                organization=self.org,
                site=self.site,
                role='cook'
            )
```

##### T010.2: Permission Tests
**File**: `zintli/cookbook/tests/test_permissions.py`

```python
from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from cookbook.models import Organization, Site, UserOrganizationSite
from cookbook.permissions import IsOrganizationAdmin, IsSiteManager

class PermissionTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('testuser', 'test@example.com', 'password')
        self.org = Organization.objects.create(name='Test Org', created_by=self.user)
        self.site = Site.objects.create(
            name='Test Site',
            organization=self.org,
            country='US',
            created_by=self.user
        )
    
    def test_organization_admin_permission(self):
        UserOrganizationSite.objects.create(
            user=self.user,
            organization=self.org,
            role='organization_admin'
        )
        
        permission = IsOrganizationAdmin()
        self.assertTrue(permission.has_permission(None, None))
    
    def test_site_manager_permission(self):
        UserOrganizationSite.objects.create(
            user=self.user,
            organization=self.org,
            site=self.site,
            role='site_manager'
        )
        
        permission = IsSiteManager()
        self.assertTrue(permission.has_permission(None, None))
```

##### T010.3: API Tests
**File**: `zintli/cookbook/tests/test_api.py`

```python
from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from cookbook.models import Organization, Site, UserOrganizationSite

class OrganizationAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('testuser', 'test@example.com', 'password')
        self.org = Organization.objects.create(name='Test Org', created_by=self.user)
        
        # Create user assignment
        UserOrganizationSite.objects.create(
            user=self.user,
            organization=self.org,
            role='organization_admin'
        )
    
    def test_organization_list(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/organizations/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
    
    def test_organization_creation(self):
        self.client.force_authenticate(user=self.user)
        data = {'name': 'New Organization', 'description': 'Test description'}
        response = self.client.post('/api/organizations/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
```

#### Acceptance Criteria
- ✅ All models have comprehensive tests
- ✅ Permission system thoroughly tested
- ✅ API endpoints tested with various scenarios
- ✅ Test coverage > 90%

#### Deliverables
- Model unit tests
- Permission system tests
- API endpoint tests
- Integration tests
- Test coverage report

---

## Summary

This comprehensive task list provides a complete roadmap for implementing the organization and sites database architecture. The tasks are organized into 4 phases:

1. **Phase 1**: Database schema updates and bug fixes
2. **Phase 2**: Permission system implementation
3. **Phase 3**: User management and site access control
4. **Phase 4**: Order management and workflow

Each task includes:
- Clear objectives and acceptance criteria
- Detailed implementation steps
- Code examples and file locations
- Testing requirements
- Deliverables

The implementation should be done in order, as later tasks depend on earlier ones. Each task is designed to be completed by a development agent with clear, actionable steps.

**Total Estimated Time**: 4 weeks  
**Critical Path**: T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010

This plan addresses all the issues mentioned:
- ✅ Site creation not reflected in database
- ✅ Role-based access control for multi-site organizations
- ✅ Order connections to sites
- ✅ User-organization-site relationships
- ✅ Comprehensive testing and validation
