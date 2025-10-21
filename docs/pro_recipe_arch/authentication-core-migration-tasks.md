# Authentication & Core Migration - Detailed Tasks

## Overview
This document provides detailed, actionable tasks for implementing authentication and core migration for Zintli's professional F&B operations system. Each task is designed to be executed by a development agent with clear deliverables and acceptance criteria.

---

## 📋 **TASK BREAKDOWN**

### **TASK T001: Database Schema Design & Migration**
**Priority**: CRITICAL | **Estimated Time**: 2 days | **Dependencies**: None

#### **Objective**
Create professional F&B database schema with multi-site support, role-based access control, and expense tracking capabilities.

#### **Detailed Actions**

##### **T001.1: Create New Django Models**
**File**: `zintli/cookbook/models/professional.py`

```python
# Models to implement:
class Organization(models.Model):
    """Multi-site organization management"""
    name = models.CharField(max_length=255)
    type = models.CharField(max_length=50, choices=[
        ('Restaurant', 'Restaurant'),
        ('Hotel', 'Hotel'),
        ('Catering', 'Catering'),
        ('Multi-site', 'Multi-site')
    ])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Site(models.Model):
    """Individual restaurant/location"""
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    address = models.TextField()
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    timezone = models.CharField(max_length=50, default='UTC')
    currency = models.CharField(max_length=3, default='USD')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

class UserProfile(models.Model):
    """Extended user profile for professional roles"""
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    role = models.CharField(max_length=50, choices=[
        ('F&B Director', 'F&B Director'),
        ('Head Chef', 'Head Chef'),
        ('Sous Chef', 'Sous Chef'),
        ('Chef R&D', 'Chef R&D'),
        ('CDP/Cook', 'CDP/Cook')
    ])
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    sites = models.ManyToManyField(Site, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

class Supplier(models.Model):
    """Supplier/vendor management"""
    name = models.CharField(max_length=255)
    contact_person = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField()
    payment_terms = models.CharField(max_length=100)
    delivery_terms = models.CharField(max_length=100)
    minimum_order = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    is_active = models.BooleanField(default=True)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

class Invoice(models.Model):
    """Invoice management for expense tracking"""
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE)
    invoice_number = models.CharField(max_length=100)
    invoice_date = models.DateField()
    total_amount = models.DecimalField(max_digits=14, decimal_places=4)
    currency = models.CharField(max_length=3, default='USD')
    status = models.CharField(max_length=20, choices=[
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('PAID', 'Paid'),
        ('DISPUTED', 'Disputed')
    ])
    submitted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='submitted_invoices')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='approved_invoices')
    created_at = models.DateTimeField(auto_now_add=True)

class InvoiceLineItem(models.Model):
    """Individual line items in invoices"""
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='line_items')
    ingredient = models.ForeignKey('cookbook.Ingredient', on_delete=models.CASCADE)
    shopping_list_item = models.ForeignKey('cookbook.ShoppingListEntry', on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.DecimalField(max_digits=14, decimal_places=4)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=4)
    total_cost = models.DecimalField(max_digits=14, decimal_places=4)
    notes = models.TextField(blank=True)

class ProductionBatch(models.Model):
    """Production batch tracking"""
    recipe_version = models.ForeignKey('cookbook.Recipe', on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE)
    planned_quantity = models.DecimalField(max_digits=14, decimal_places=4)
    actual_quantity = models.DecimalField(max_digits=14, decimal_places=4, null=True, blank=True)
    actual_yield_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    production_date = models.DateField()
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
```

##### **T001.2: Create Database Migrations**
**File**: `zintli/cookbook/migrations/XXXX_add_professional_models.py`

```python
# Migration to create:
# - Organization table
# - Site table
# - UserProfile table
# - Supplier table
# - Invoice table
# - InvoiceLineItem table
# - ProductionBatch table
# - Foreign key relationships
# - Indexes for performance
```

##### **T001.3: Data Migration Scripts**
**File**: `zintli/cookbook/management/commands/migrate_to_professional.py`

```python
# Script to:
# - Create default organization for existing users
# - Migrate existing users to UserProfile
# - Preserve existing recipe data
# - Create default site for existing users
# - Backup existing data before migration
```

#### **Acceptance Criteria**
- [ ] All new models created and tested
- [ ] Database migrations run successfully
- [ ] Existing data preserved and migrated
- [ ] Foreign key relationships established
- [ ] Database indexes created for performance
- [ ] Migration rollback procedures tested

#### **Testing Requirements**
- [ ] Unit tests for all new models
- [ ] Migration testing with sample data
- [ ] Data integrity validation
- [ ] Performance testing with large datasets

---

### **TASK T002: Docker Container Setup**
**Priority**: HIGH | **Estimated Time**: 1 day | **Dependencies**: T001

#### **Objective**
Set up production-ready Docker containers for development and production environments.

#### **Detailed Actions**

##### **T002.1: Create Docker Compose Configuration**
**File**: `zintli/docker-compose.yml`

```yaml
version: '3.8'

services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: zintli
      POSTGRES_USER: zintli_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U zintli_user -d zintli"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: .
    environment:
      - DATABASE_URL=postgresql://zintli_user:${DB_PASSWORD}@db:5432/zintli
      - REDIS_URL=redis://redis:6379
      - DEBUG=${DEBUG:-False}
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    ports:
      - "8000:8000"
    volumes:
      - ./mediafiles:/app/mediafiles
      - ./staticfiles:/app/staticfiles
      - .:/app
    command: >
      sh -c "python manage.py migrate &&
             python manage.py collectstatic --noinput &&
             python manage.py runserver 0.0.0.0:8000"

  celery:
    build: .
    environment:
      - DATABASE_URL=postgresql://zintli_user:${DB_PASSWORD}@db:5432/zintli
      - REDIS_URL=redis://redis:6379
      - DEBUG=${DEBUG:-False}
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      - db
      - redis
    volumes:
      - .:/app
    command: celery -A recipes worker -l info

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
      - ./staticfiles:/var/www/static
      - ./mediafiles:/var/www/media
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

##### **T002.2: Create Production Docker Compose**
**File**: `zintli/docker-compose.prod.yml`

```yaml
version: '3.8'

services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - zintli-network
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    networks:
      - zintli-network
    restart: unless-stopped

  backend:
    build: .
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@db:5432/${DB_NAME}
      - REDIS_URL=redis://redis:6379
      - DEBUG=False
      - SECRET_KEY=${SECRET_KEY}
      - ALLOWED_HOSTS=${ALLOWED_HOSTS}
    depends_on:
      - db
      - redis
    volumes:
      - mediafiles:/app/mediafiles
      - staticfiles:/app/staticfiles
    networks:
      - zintli-network
    restart: unless-stopped
    command: >
      sh -c "python manage.py migrate &&
             python manage.py collectstatic --noinput &&
             gunicorn recipes.wsgi:application --bind 0.0.0.0:8000 --workers 3"

  celery:
    build: .
    environment:
      - DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@db:5432/${DB_NAME}
      - REDIS_URL=redis://redis:6379
      - DEBUG=False
      - SECRET_KEY=${SECRET_KEY}
    depends_on:
      - db
      - redis
    volumes:
      - mediafiles:/app/mediafiles
    networks:
      - zintli-network
    restart: unless-stopped
    command: celery -A recipes worker -l info

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.prod.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
      - staticfiles:/var/www/static
      - mediafiles:/var/www/media
    depends_on:
      - backend
    networks:
      - zintli-network
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
  mediafiles:
  staticfiles:

networks:
  zintli-network:
    driver: bridge
```

##### **T002.3: Create Nginx Configuration**
**File**: `zintli/nginx.conf`

```nginx
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    upstream backend {
        server backend:8000;
    }

    server {
        listen 80;
        server_name localhost;

        location /static/ {
            alias /var/www/static/;
        }

        location /media/ {
            alias /var/www/media/;
        }

        location / {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

#### **Acceptance Criteria**
- [ ] Docker Compose files created for development and production
- [ ] All services start successfully
- [ ] Database connections established
- [ ] Redis caching functional
- [ ] Nginx reverse proxy working
- [ ] Health checks implemented
- [ ] Volume persistence configured

#### **Testing Requirements**
- [ ] Container startup testing
- [ ] Service connectivity testing
- [ ] Health check validation
- [ ] Volume mount testing
- [ ] Network communication testing

---

### **TASK T003: Environment Configuration**
**Priority**: HIGH | **Estimated Time**: 1 day | **Dependencies**: T002

#### **Objective**
Set up secure environment configuration and credential management for all environments.

#### **Detailed Actions**

##### **T003.1: Create Environment Files**
**File**: `zintli/.env.example`

```bash
# Database Configuration
DATABASE_URL=postgresql://zintli_user:password@localhost:5432/zintli
DB_NAME=zintli
DB_USER=zintli_user
DB_PASSWORD=secure_password_here
DB_HOST=localhost
DB_PORT=5432

# Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Django Configuration
SECRET_KEY=your-secret-key-here
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com

# Security Configuration
CORS_ALLOWED_ORIGINS=http://localhost:3000,exp://localhost:19000
CORS_ALLOW_CREDENTIALS=True

# JWT Configuration
JWT_SECRET_KEY=your-jwt-secret-key-here
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=1440

# OAuth2 Configuration
OAUTH2_CLIENT_ID=your-oauth2-client-id
OAUTH2_CLIENT_SECRET=your-oauth2-client-secret

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
EMAIL_USE_TLS=True
DEFAULT_FROM_EMAIL=noreply@zintli.com

# File Storage
MEDIA_ROOT=/app/mediafiles
STATIC_ROOT=/app/staticfiles
MEDIA_URL=/media/
STATIC_URL=/static/

# External APIs
FDC_API_KEY=your-fdc-api-key
AI_RATELIMIT=60/hour

# Monitoring
ENABLE_METRICS=False
LOG_LEVEL=INFO
```

**File**: `zintli/.env.development`

```bash
# Development Environment
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0
CORS_ALLOW_ALL_ORIGINS=True
CORS_ALLOW_CREDENTIALS=True

# Development Database
DATABASE_URL=postgresql://zintli_user:dev_password@db:5432/zintli_dev
REDIS_URL=redis://redis:6379

# Development JWT (shorter lifetimes for testing)
JWT_ACCESS_TOKEN_LIFETIME=15
JWT_REFRESH_TOKEN_LIFETIME=60

# Development Email (console backend)
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend

# Development Logging
LOG_LEVEL=DEBUG
```

**File**: `zintli/.env.production`

```bash
# Production Environment
DEBUG=False
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
CORS_ALLOWED_ORIGINS=https://your-mobile-app.com

# Production Database (use strong passwords)
DATABASE_URL=postgresql://zintli_prod:strong_prod_password@db:5432/zintli_prod
REDIS_URL=redis://redis:6379

# Production JWT (longer lifetimes)
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=1440

# Production Email
EMAIL_HOST=smtp.your-provider.com
EMAIL_PORT=587
EMAIL_HOST_USER=production@your-domain.com
EMAIL_HOST_PASSWORD=production_email_password
EMAIL_USE_TLS=True

# Production Security
SECURE_SSL_REDIRECT=True
SECURE_HSTS_SECONDS=31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS=True
SECURE_HSTS_PRELOAD=True

# Production Monitoring
ENABLE_METRICS=True
LOG_LEVEL=WARNING
```

##### **T003.2: Update Django Settings**
**File**: `zintli/recipes/settings.py`

```python
# Add to existing settings.py

# Professional F&B Settings
PROFESSIONAL_MODE = extract_bool('PROFESSIONAL_MODE', True)
MULTI_SITE_ENABLED = extract_bool('MULTI_SITE_ENABLED', True)

# JWT Settings
from datetime import timedelta

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_ACCESS_TOKEN_LIFETIME', 60))),
    'REFRESH_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_REFRESH_TOKEN_LIFETIME', 1440))),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': os.getenv('JWT_SECRET_KEY', SECRET_KEY),
    'VERIFYING_KEY': None,
    'AUDIENCE': None,
    'ISSUER': None,
    'JWK_URL': None,
    'LEEWAY': 0,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
    'USER_AUTHENTICATION_RULE': 'rest_framework_simplejwt.authentication.default_user_authentication_rule',
    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
    'TOKEN_TYPE_CLAIM': 'token_type',
    'JTI_CLAIM': 'jti',
    'SLIDING_TOKEN_REFRESH_EXP_CLAIM': 'refresh_exp',
    'SLIDING_TOKEN_LIFETIME': timedelta(minutes=5),
    'SLIDING_TOKEN_REFRESH_LIFETIME': timedelta(days=1),
}

# CORS Settings for Mobile App
CORS_ALLOWED_ORIGINS = extract_comma_list('CORS_ALLOWED_ORIGINS', [
    'http://localhost:3000',
    'exp://localhost:19000'
])
CORS_ALLOW_CREDENTIALS = extract_bool('CORS_ALLOW_CREDENTIALS', True)

# Rate Limiting
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'oauth2_provider.contrib.rest_framework.OAuth2Authentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle'
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '100/hour',
        'user': '1000/hour'
    }
}

# Professional User Roles
USER_ROLES = {
    'F_B_DIRECTOR': 'F&B Director',
    'HEAD_CHEF': 'Head Chef',
    'SOUS_CHEF': 'Sous Chef',
    'CHEF_RD': 'Chef R&D',
    'CDP_COOK': 'CDP/Cook'
}

# Multi-site Configuration
DEFAULT_SITE_ID = int(os.getenv('DEFAULT_SITE_ID', 1))
DEFAULT_ORGANIZATION_ID = int(os.getenv('DEFAULT_ORGANIZATION_ID', 1))
```

##### **T003.3: Create Credential Management Script**
**File**: `zintli/scripts/setup_credentials.py`

```python
#!/usr/bin/env python3
"""
Credential setup script for Zintli
Generates secure credentials and updates environment files
"""

import os
import secrets
import string
from pathlib import Path

def generate_secret_key():
    """Generate a secure Django secret key"""
    return ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(50))

def generate_password(length=16):
    """Generate a secure password"""
    alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
    return ''.join(secrets.choice(alphabet) for _ in range(length))

def generate_jwt_secret():
    """Generate a secure JWT secret"""
    return secrets.token_urlsafe(32)

def setup_credentials():
    """Set up all required credentials"""
    base_dir = Path(__file__).parent.parent
    
    # Generate credentials
    secret_key = generate_secret_key()
    db_password = generate_password(20)
    jwt_secret = generate_jwt_secret()
    oauth2_client_secret = generate_password(32)
    
    # Update .env.example
    env_example = base_dir / '.env.example'
    if env_example.exists():
        content = env_example.read_text()
        content = content.replace('your-secret-key-here', secret_key)
        content = content.replace('secure_password_here', db_password)
        content = content.replace('your-jwt-secret-key-here', jwt_secret)
        content = content.replace('your-oauth2-client-secret', oauth2_client_secret)
        env_example.write_text(content)
    
    print("Credentials generated and updated in .env.example")
    print("Please copy .env.example to .env and update with your specific values")

if __name__ == '__main__':
    setup_credentials()
```

#### **Acceptance Criteria**
- [ ] Environment files created for all environments
- [ ] Django settings updated with professional configuration
- [ ] JWT authentication configured
- [ ] CORS settings configured for mobile app
- [ ] Credential generation script working
- [ ] Security settings implemented
- [ ] Rate limiting configured

#### **Testing Requirements**
- [ ] Environment variable loading tested
- [ ] JWT token generation tested
- [ ] CORS headers validated
- [ ] Rate limiting tested
- [ ] Security headers verified

---

### **TASK T004: Professional User Management**
**Priority**: HIGH | **Estimated Time**: 2 days | **Dependencies**: T001, T003

#### **Objective**
Implement professional user management with role-based access control and multi-site support.

#### **Detailed Actions**

##### **T004.1: Create User Management API**
**File**: `zintli/cookbook/api/serializers.py`

```python
# Add to existing serializers.py

class UserProfileSerializer(serializers.ModelSerializer):
    sites = SiteSerializer(many=True, read_only=True)
    site_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = UserProfile
        fields = [
            'id', 'role', 'organization', 'sites', 'site_ids',
            'phone', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def update(self, instance, validated_data):
        site_ids = validated_data.pop('site_ids', None)
        if site_ids is not None:
            instance.sites.set(site_ids)
        return super().update(instance, validated_data)

class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer()
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'is_active', 'date_joined', 'profile'
        ]
        read_only_fields = ['id', 'date_joined']

class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    profile = UserProfileSerializer()
    
    class Meta:
        model = User
        fields = [
            'username', 'email', 'first_name', 'last_name',
            'password', 'profile'
        ]
    
    def create(self, validated_data):
        profile_data = validated_data.pop('profile')
        password = validated_data.pop('password')
        
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()
        
        UserProfile.objects.create(user=user, **profile_data)
        return user
```

**File**: `zintli/cookbook/api/views.py`

```python
# Add to existing views.py

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related('profile').prefetch_related('profile__sites')
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsFBDirectorOrOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['profile__role', 'profile__organization', 'is_active']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering_fields = ['username', 'email', 'date_joined']
    ordering = ['username']

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer

    @action(detail=True, methods=['post'])
    def change_role(self, request, pk=None):
        """Change user role (F&B Director only)"""
        user = self.get_object()
        new_role = request.data.get('role')
        
        if new_role not in dict(USER_ROLES).values():
            return Response(
                {'error': 'Invalid role'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        user.profile.role = new_role
        user.profile.save()
        
        return Response({'message': 'Role updated successfully'})

    @action(detail=True, methods=['post'])
    def assign_sites(self, request, pk=None):
        """Assign sites to user"""
        user = self.get_object()
        site_ids = request.data.get('site_ids', [])
        
        # Validate site IDs
        sites = Site.objects.filter(id__in=site_ids)
        if len(sites) != len(site_ids):
            return Response(
                {'error': 'Invalid site IDs'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        user.profile.sites.set(sites)
        return Response({'message': 'Sites assigned successfully'})

class OrganizationViewSet(viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsAuthenticated, IsFBDirector]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    search_fields = ['name']

class SiteViewSet(viewsets.ModelViewSet):
    queryset = Site.objects.select_related('organization')
    serializer_class = SiteSerializer
    permission_classes = [IsAuthenticated, IsFBDirectorOrHeadChef]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['organization', 'is_active']
    search_fields = ['name', 'address']

    @action(detail=True, methods=['get'])
    def users(self, request, pk=None):
        """Get all users assigned to this site"""
        site = self.get_object()
        users = User.objects.filter(profile__sites=site)
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)
```

##### **T004.2: Create Permission Classes**
**File**: `zintli/cookbook/api/permissions.py`

```python
from rest_framework import permissions
from django.contrib.auth.models import User

class IsFBDirector(permissions.BasePermission):
    """Permission for F&B Director role"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role == 'F&B Director'
        )

class IsHeadChef(permissions.BasePermission):
    """Permission for Head Chef role"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role in ['F&B Director', 'Head Chef']
        )

class IsSousChef(permissions.BasePermission):
    """Permission for Sous Chef role"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role in ['F&B Director', 'Head Chef', 'Sous Chef']
        )

class IsChefRD(permissions.BasePermission):
    """Permission for Chef R&D role"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role in ['F&B Director', 'Head Chef', 'Chef R&D']
        )

class IsCDPCook(permissions.BasePermission):
    """Permission for CDP/Cook role"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role in ['F&B Director', 'Head Chef', 'Sous Chef', 'CDP/Cook']
        )

class IsFBDirectorOrOwner(permissions.BasePermission):
    """Permission for F&B Director or object owner"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role == 'F&B Director'
        )
    
    def has_object_permission(self, request, view, obj):
        return (
            request.user.profile.role == 'F&B Director' or
            obj == request.user
        )

class IsFBDirectorOrHeadChef(permissions.BasePermission):
    """Permission for F&B Director or Head Chef"""
    
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            hasattr(request.user, 'profile') and
            request.user.profile.role in ['F&B Director', 'Head Chef']
        )
```

##### **T004.3: Create User Management Views**
**File**: `zintli/cookbook/views/professional.py`

```python
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import render, redirect
from django.contrib import messages
from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

@login_required
def user_dashboard(request):
    """Professional user dashboard"""
    user_profile = request.user.profile
    context = {
        'user_profile': user_profile,
        'sites': user_profile.sites.all(),
        'role': user_profile.role,
        'organization': user_profile.organization,
    }
    return render(request, 'professional/dashboard.html', context)

@login_required
def site_selection(request):
    """Site selection for multi-site users"""
    user_profile = request.user.profile
    sites = user_profile.sites.all()
    
    if sites.count() == 1:
        # Auto-select if only one site
        request.session['selected_site_id'] = sites.first().id
        return redirect('professional:dashboard')
    
    if request.method == 'POST':
        site_id = request.POST.get('site_id')
        if site_id and sites.filter(id=site_id).exists():
            request.session['selected_site_id'] = site_id
            return redirect('professional:dashboard')
        else:
            messages.error(request, 'Invalid site selection')
    
    context = {
        'sites': sites,
        'current_site_id': request.session.get('selected_site_id')
    }
    return render(request, 'professional/site_selection.html', context)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile_api(request):
    """Get current user profile"""
    user = request.user
    serializer = UserSerializer(user)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def switch_site_api(request):
    """Switch current site"""
    site_id = request.data.get('site_id')
    user_profile = request.user.profile
    
    if not user_profile.sites.filter(id=site_id).exists():
        return Response(
            {'error': 'Site not accessible'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    request.session['selected_site_id'] = site_id
    return Response({'message': 'Site switched successfully'})
```

#### **Acceptance Criteria**
- [ ] User management API endpoints created
- [ ] Role-based permission classes implemented
- [ ] Multi-site user assignment working
- [ ] User profile management functional
- [ ] Site selection interface working
- [ ] API authentication integrated
- [ ] User dashboard created

#### **Testing Requirements**
- [ ] User creation and management tests
- [ ] Role-based permission tests
- [ ] Multi-site assignment tests
- [ ] API endpoint tests
- [ ] Authentication flow tests

---

### **TASK T005: JWT Authentication System**
**Priority**: HIGH | **Estimated Time**: 2 days | **Dependencies**: T003, T004

#### **Objective**
Implement JWT authentication system for mobile app with refresh tokens and security features.

#### **Detailed Actions**

##### **T005.1: Install JWT Dependencies**
**File**: `zintli/requirements.txt`

```txt
# Add to existing requirements.txt
djangorestframework-simplejwt==5.3.0
djangorestframework-simplejwt[crypto]==5.3.0
```

##### **T005.2: Create JWT Authentication Views**
**File**: `zintli/cookbook/api/auth.py`

```python
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from .serializers import UserSerializer, UserProfileSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT token view with user profile data"""
    
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        
        if response.status_code == 200:
            # Get user from token
            username = request.data.get('username')
            user = User.objects.get(username=username)
            
            # Add user profile data to response
            response.data['user'] = UserSerializer(user).data
            response.data['profile'] = UserProfileSerializer(user.profile).data
            
            # Add available sites
            response.data['sites'] = [
                {
                    'id': site.id,
                    'name': site.name,
                    'organization': site.organization.name
                }
                for site in user.profile.sites.all()
            ]
        
        return response

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    """Register new professional user"""
    serializer = UserCreateSerializer(data=request.data)
    
    if serializer.is_valid():
        user = serializer.save()
        
        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        access = refresh.access_token
        
        return Response({
            'access': str(access),
            'refresh': str(refresh),
            'user': UserSerializer(user).data,
            'profile': UserProfileSerializer(user.profile).data
        }, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_user(request):
    """Logout user and blacklist token"""
    try:
        refresh_token = request.data["refresh"]
        token = RefreshToken(refresh_token)
        token.blacklist()
        return Response({'message': 'Successfully logged out'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refresh_token(request):
    """Refresh JWT token"""
    try:
        refresh_token = request.data["refresh"]
        token = RefreshToken(refresh_token)
        access = token.access_token
        
        return Response({
            'access': str(access)
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': 'Invalid refresh token'}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def verify_token(request):
    """Verify JWT token validity"""
    return Response({
        'valid': True,
        'user': UserSerializer(request.user).data,
        'profile': UserProfileSerializer(request.user.profile).data
    }, status=status.HTTP_200_OK)
```

##### **T005.3: Create JWT Middleware**
**File**: `zintli/cookbook/middleware/jwt_middleware.py`

```python
from django.utils.deprecation import MiddlewareMixin
from django.http import JsonResponse
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError
import logging

logger = logging.getLogger(__name__)

class JWTMiddleware(MiddlewareMixin):
    """Middleware to handle JWT tokens for mobile app"""
    
    def process_request(self, request):
        # Skip JWT processing for certain paths
        skip_paths = [
            '/admin/',
            '/api/auth/',
            '/api/docs/',
            '/static/',
            '/media/',
        ]
        
        if any(request.path.startswith(path) for path in skip_paths):
            return None
        
        # Check for JWT token in Authorization header
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            
            try:
                # Validate token
                access_token = AccessToken(token)
                user_id = access_token['user_id']
                
                # Add user to request
                from django.contrib.auth.models import User
                request.user = User.objects.get(id=user_id)
                request._jwt_token = access_token
                
            except TokenError as e:
                logger.warning(f"Invalid JWT token: {e}")
                return JsonResponse({'error': 'Invalid token'}, status=401)
            except User.DoesNotExist:
                logger.warning(f"User not found for JWT token")
                return JsonResponse({'error': 'User not found'}, status=401)
        
        return None
```

##### **T005.4: Update URL Configuration**
**File**: `zintli/cookbook/api/urls.py`

```python
# Add to existing urls.py
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .auth import (
    CustomTokenObtainPairView,
    register_user,
    logout_user,
    refresh_token,
    verify_token
)

urlpatterns = [
    # JWT Authentication
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/register/', register_user, name='register_user'),
    path('auth/logout/', logout_user, name='logout_user'),
    path('auth/verify/', verify_token, name='verify_token'),
    
    # Professional User Management
    path('users/', UserViewSet.as_view({'get': 'list', 'post': 'create'}), name='user-list'),
    path('users/<int:pk>/', UserViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='user-detail'),
    path('users/<int:pk>/change-role/', UserViewSet.as_view({'post': 'change_role'}), name='user-change-role'),
    path('users/<int:pk>/assign-sites/', UserViewSet.as_view({'post': 'assign_sites'}), name='user-assign-sites'),
    
    # Organization and Site Management
    path('organizations/', OrganizationViewSet.as_view({'get': 'list', 'post': 'create'}), name='organization-list'),
    path('organizations/<int:pk>/', OrganizationViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='organization-detail'),
    
    path('sites/', SiteViewSet.as_view({'get': 'list', 'post': 'create'}), name='site-list'),
    path('sites/<int:pk>/', SiteViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='site-detail'),
    path('sites/<int:pk>/users/', SiteViewSet.as_view({'get': 'users'}), name='site-users'),
]
```

#### **Acceptance Criteria**
- [ ] JWT authentication endpoints working
- [ ] Token refresh mechanism functional
- [ ] User registration with profile creation
- [ ] Token blacklisting on logout
- [ ] JWT middleware for API protection
- [ ] Mobile app authentication flow
- [ ] Security headers and CORS configured

#### **Testing Requirements**
- [ ] JWT token generation and validation tests
- [ ] Authentication flow tests
- [ ] Token refresh tests
- [ ] Logout and blacklist tests
- [ ] Middleware security tests
- [ ] API endpoint protection tests

---

### **TASK T006: Professional Recipe Management API**
**Priority**: HIGH | **Estimated Time**: 3 days | **Dependencies**: T004, T005

#### **Objective**
Create professional recipe management API with approval workflows, cost tracking, and version control.

#### **Detailed Actions**

##### **T006.1: Extend Recipe Models**
**File**: `zintli/cookbook/models/recipe.py`

```python
# Add to existing recipe models

class RecipeVersion(models.Model):
    """Recipe version control for professional use"""
    recipe = models.ForeignKey('Recipe', on_delete=models.CASCADE, related_name='versions')
    version = models.PositiveIntegerField()
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Cost tracking
    cost = models.DecimalField(max_digits=14, decimal_places=4, default=0)
    sale_price = models.DecimalField(max_digits=14, decimal_places=4, default=0)
    gross_profit = models.DecimalField(max_digits=14, decimal_places=4, default=0)
    gross_profit_margin = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    
    # Approval workflow
    status = models.CharField(max_length=20, choices=[
        ('DRAFT', 'Draft'),
        ('PENDING_APPROVAL', 'Pending Approval'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('ARCHIVED', 'Archived')
    ], default='DRAFT')
    
    is_approved = models.BooleanField(default=False)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_versions')
    approved_at = models.DateTimeField(null=True, blank=True)
    
    # Version control
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_versions')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['recipe', 'version']
        ordering = ['-version']

class RecipeIngredient(models.Model):
    """Recipe ingredients with cost tracking"""
    recipe_version = models.ForeignKey(RecipeVersion, on_delete=models.CASCADE, related_name='ingredients')
    ingredient = models.ForeignKey('Ingredient', on_delete=models.CASCADE)
    quantity = models.DecimalField(max_digits=14, decimal_places=4)
    unit = models.CharField(max_length=50)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=4, default=0)
    total_cost = models.DecimalField(max_digits=14, decimal_places=4, default=0)
    notes = models.TextField(blank=True)
    is_optional = models.BooleanField(default=False)
    
    # Substitutions
    substitutions = models.ManyToManyField('Ingredient', blank=True, related_name='substituted_in')
    
    class Meta:
        unique_together = ['recipe_version', 'ingredient']

class RecipeInstruction(models.Model):
    """Recipe instructions with timing"""
    recipe_version = models.ForeignKey(RecipeVersion, on_delete=models.CASCADE, related_name='instructions')
    step = models.PositiveIntegerField()
    instruction = models.TextField()
    time_minutes = models.PositiveIntegerField(default=0)
    temperature = models.PositiveIntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
    
    class Meta:
        unique_together = ['recipe_version', 'step']
        ordering = ['step']

class CostVarianceAlert(models.Model):
    """Cost variance alerts for 15% threshold"""
    recipe_version = models.ForeignKey(RecipeVersion, on_delete=models.CASCADE)
    previous_cost = models.DecimalField(max_digits=14, decimal_places=4)
    current_cost = models.DecimalField(max_digits=14, decimal_places=4)
    variance_percentage = models.DecimalField(max_digits=5, decimal_places=2)
    threshold_exceeded = models.BooleanField(default=False)
    
    # Alert management
    status = models.CharField(max_length=20, choices=[
        ('ACTIVE', 'Active'),
        'ACKNOWLEDGED', 'Acknowledged'),
        ('RESOLVED', 'Resolved'),
        ('IGNORED', 'Ignored')
    ], default='ACTIVE')
    
    created_at = models.DateTimeField(auto_now_add=True)
    acknowledged_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
```

##### **T006.2: Create Recipe API Serializers**
**File**: `zintli/cookbook/api/serializers.py`

```python
# Add to existing serializers.py

class RecipeIngredientSerializer(serializers.ModelSerializer):
    ingredient_name = serializers.CharField(source='ingredient.name', read_only=True)
    ingredient_category = serializers.CharField(source='ingredient.category', read_only=True)
    substitutions = IngredientSerializer(many=True, read_only=True)
    
    class Meta:
        model = RecipeIngredient
        fields = [
            'id', 'ingredient', 'ingredient_name', 'ingredient_category',
            'quantity', 'unit', 'unit_cost', 'total_cost', 'notes',
            'is_optional', 'substitutions'
        ]

class RecipeInstructionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecipeInstruction
        fields = ['id', 'step', 'instruction', 'time_minutes', 'temperature', 'notes']

class RecipeVersionSerializer(serializers.ModelSerializer):
    ingredients = RecipeIngredientSerializer(many=True, read_only=True)
    instructions = RecipeInstructionSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    approved_by_name = serializers.CharField(source='approved_by.get_full_name', read_only=True)
    
    class Meta:
        model = RecipeVersion
        fields = [
            'id', 'version', 'name', 'description', 'cost', 'sale_price',
            'gross_profit', 'gross_profit_margin', 'status', 'is_approved',
            'approved_by', 'approved_by_name', 'approved_at', 'created_by',
            'created_by_name', 'created_at', 'updated_at', 'ingredients', 'instructions'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']

class RecipeSerializer(serializers.ModelSerializer):
    current_version = RecipeVersionSerializer(read_only=True)
    versions = RecipeVersionSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = Recipe
        fields = [
            'id', 'name', 'description', 'category', 'cuisine', 'difficulty',
            'prep_time', 'cook_time', 'servings', 'yield', 'unit', 'status',
            'created_by', 'created_by_name', 'created_at', 'updated_at',
            'current_version', 'versions'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']

class RecipeCreateSerializer(serializers.ModelSerializer):
    ingredients = RecipeIngredientSerializer(many=True)
    instructions = RecipeInstructionSerializer(many=True)
    
    class Meta:
        model = Recipe
        fields = [
            'name', 'description', 'category', 'cuisine', 'difficulty',
            'prep_time', 'cook_time', 'servings', 'yield', 'unit',
            'ingredients', 'instructions'
        ]
    
    def create(self, validated_data):
        ingredients_data = validated_data.pop('ingredients')
        instructions_data = validated_data.pop('instructions')
        
        # Create recipe
        recipe = Recipe.objects.create(**validated_data)
        
        # Create initial version
        version = RecipeVersion.objects.create(
            recipe=recipe,
            version=1,
            name=recipe.name,
            description=recipe.description,
            created_by=self.context['request'].user
        )
        
        # Create ingredients
        for ingredient_data in ingredients_data:
            RecipeIngredient.objects.create(recipe_version=version, **ingredient_data)
        
        # Create instructions
        for instruction_data in instructions_data:
            RecipeInstruction.objects.create(recipe_version=version, **instruction_data)
        
        # Calculate costs
        version.calculate_costs()
        
        return recipe
```

##### **T006.3: Create Recipe API Views**
**File**: `zintli/cookbook/api/views.py`

```python
# Add to existing views.py

class RecipeViewSet(viewsets.ModelViewSet):
    queryset = Recipe.objects.select_related('created_by').prefetch_related('versions')
    serializer_class = RecipeSerializer
    permission_classes = [IsAuthenticated, IsSousChef]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'cuisine', 'difficulty', 'status']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at', 'updated_at']
    ordering = ['-updated_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return RecipeCreateSerializer
        return RecipeSerializer

    def get_queryset(self):
        """Filter recipes by user's accessible sites"""
        user = self.request.user
        if user.profile.role == 'F&B Director':
            return Recipe.objects.all()
        else:
            # Filter by user's sites
            user_sites = user.profile.sites.all()
            return Recipe.objects.filter(site__in=user_sites)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Approve recipe version (F&B Director or Head Chef)"""
        recipe = self.get_object()
        version_id = request.data.get('version_id')
        
        if not version_id:
            return Response(
                {'error': 'Version ID required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            version = recipe.versions.get(id=version_id)
            version.approve(request.user)
            
            return Response({
                'message': 'Recipe approved successfully',
                'version': RecipeVersionSerializer(version).data
            })
        except RecipeVersion.DoesNotExist:
            return Response(
                {'error': 'Version not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['post'])
    def revert(self, request, pk=None):
        """Revert recipe to previous version"""
        recipe = self.get_object()
        version_id = request.data.get('version_id')
        
        try:
            version = recipe.versions.get(id=version_id)
            recipe.revert_to_version(version)
            
            return Response({
                'message': 'Recipe reverted successfully',
                'current_version': RecipeVersionSerializer(recipe.current_version).data
            })
        except RecipeVersion.DoesNotExist:
            return Response(
                {'error': 'Version not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['post'])
    def create_version(self, request, pk=None):
        """Create new version of recipe"""
        recipe = self.get_object()
        
        # Create new version
        new_version = recipe.create_new_version(
            name=request.data.get('name', recipe.name),
            description=request.data.get('description', recipe.description),
            created_by=request.user
        )
        
        # Update ingredients if provided
        ingredients_data = request.data.get('ingredients', [])
        for ingredient_data in ingredients_data:
            RecipeIngredient.objects.create(recipe_version=new_version, **ingredient_data)
        
        # Update instructions if provided
        instructions_data = request.data.get('instructions', [])
        for instruction_data in instructions_data:
            RecipeInstruction.objects.create(recipe_version=new_version, **instruction_data)
        
        # Calculate costs
        new_version.calculate_costs()
        
        return Response({
            'message': 'New version created successfully',
            'version': RecipeVersionSerializer(new_version).data
        }, status=status.HTTP_201_CREATED)

class CostVarianceAlertViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = CostVarianceAlert.objects.select_related('recipe_version', 'acknowledged_by')
    serializer_class = CostVarianceAlertSerializer
    permission_classes = [IsAuthenticated, IsHeadChef]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['status', 'threshold_exceeded']
    ordering = ['-created_at']

    def get_queryset(self):
        """Filter alerts by user's accessible sites"""
        user = self.request.user
        if user.profile.role == 'F&B Director':
            return CostVarianceAlert.objects.all()
        else:
            user_sites = user.profile.sites.all()
            return CostVarianceAlert.objects.filter(
                recipe_version__recipe__site__in=user_sites
            )

    @action(detail=True, methods=['post'])
    def acknowledge(self, request, pk=None):
        """Acknowledge cost variance alert"""
        alert = self.get_object()
        alert.acknowledge(request.user)
        
        return Response({
            'message': 'Alert acknowledged successfully'
        })
```

#### **Acceptance Criteria**
- [ ] Recipe version control implemented
- [ ] Cost tracking and calculation working
- [ ] Approval workflow functional
- [ ] Cost variance alerts working
- [ ] API endpoints for all recipe operations
- [ ] Permission-based access control
- [ ] Recipe creation with ingredients and instructions

#### **Testing Requirements**
- [ ] Recipe CRUD operation tests
- [ ] Version control tests
- [ ] Cost calculation tests
- [ ] Approval workflow tests
- [ ] Permission tests
- [ ] API endpoint tests

---

## 📊 **TASK EXECUTION SUMMARY**

### **Critical Path Dependencies**
```
T001 (Database) → T002 (Docker) → T003 (Environment)
                ↓
T004 (User Management) → T005 (JWT Auth) → T006 (Recipe API)
```

### **Parallel Execution Opportunities**
- **T001.1 & T001.2**: Database models and migrations can be developed in parallel
- **T002.1 & T002.2**: Development and production Docker configs
- **T004.1 & T004.2**: User API and permission classes
- **T005.1 & T005.2**: JWT views and middleware

### **Testing Strategy**
1. **Unit Tests**: Each model and view
2. **Integration Tests**: API endpoints and database
3. **Authentication Tests**: JWT flow and permissions
4. **Performance Tests**: Database queries and API response times
5. **Security Tests**: CORS, rate limiting, and authentication

### **Success Metrics**
- [ ] All tasks completed within estimated time
- [ ] 90%+ test coverage for new code
- [ ] API response times < 200ms
- [ ] Zero critical security vulnerabilities
- [ ] Successful mobile app authentication
- [ ] Database migrations preserve all existing data

This detailed task breakdown provides clear, actionable steps for implementing the authentication and core migration for Zintli's professional F&B operations system. Each task includes specific deliverables, acceptance criteria, and testing requirements to ensure successful implementation.








