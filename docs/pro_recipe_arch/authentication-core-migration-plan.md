# Authentication & Core Migration Plan

## Overview
This document outlines the comprehensive plan for implementing authentication and core migration for Zintli's professional F&B operations system. Following the brownfield development process, we'll build upon the existing Tandoor codebase while adding professional features and mobile API support.

---

## 🎯 **PROJECT CONTEXT**

### **Current State Analysis**
- **Existing Codebase**: Tandoor Django application with Vue.js frontend
- **Database**: PostgreSQL with existing recipe management schema
- **Authentication**: Django allauth with OAuth2 support
- **API**: Django REST Framework with OpenAPI documentation
- **Infrastructure**: Docker-based deployment with nginx

### **Target State**
- **Professional Focus**: Multi-site F&B operations with role-based access
- **Mobile API**: React Native app with dedicated API endpoints
- **Enhanced Authentication**: Professional user roles and site management
- **Database**: Extended schema for professional features
- **Security**: Enhanced CORS, rate limiting, and API security

---

## 📋 **IMPLEMENTATION PHASES**

### **Phase 1: Database & Infrastructure Setup (Week 1)**

#### **Task 1.1: Database Schema Migration**
**Priority**: HIGH | **Estimated Time**: 2 days

**Objectives**:
- Create professional F&B database schema
- Migrate existing Tandoor data
- Set up multi-site support
- Implement role-based access control

**Actions**:
1. **Create New Database Models**
   ```python
   # New models to implement
   - Organization (multi-site support)
   - Site (restaurant locations)
   - UserProfile (professional roles)
   - Supplier (vendor management)
   - Invoice (expense tracking)
   - ProductionBatch (production planning)
   ```

2. **Database Migration Strategy**
   - Create migration scripts for existing data
   - Preserve existing recipe and user data
   - Add new professional tables
   - Set up foreign key relationships

3. **Data Migration Scripts**
   - Migrate existing users to new schema
   - Convert existing recipes to professional format
   - Preserve existing shopping lists and ingredients

**Deliverables**:
- [ ] Database migration scripts
- [ ] New Django models
- [ ] Data migration documentation
- [ ] Backup and rollback procedures

#### **Task 1.2: Docker Container Setup**
**Priority**: HIGH | **Estimated Time**: 1 day

**Objectives**:
- Set up production-ready Docker containers
- Configure development environment
- Implement container orchestration
- Set up monitoring and logging

**Actions**:
1. **Create Docker Compose Configuration**
   ```yaml
   # Services to implement
   - postgres:16-alpine (database)
   - redis:7-alpine (caching)
   - zintli-backend (Django API)
   - zintli-frontend (React Native build)
   - nginx (reverse proxy)
   - celery (background tasks)
   ```

2. **Environment Configuration**
   - Development environment setup
   - Production environment configuration
   - Environment variable management
   - Secrets management

3. **Container Optimization**
   - Multi-stage builds for smaller images
   - Health checks and monitoring
   - Log aggregation
   - Resource limits

**Deliverables**:
- [ ] Docker Compose files
- [ ] Environment configuration
- [ ] Container documentation
- [ ] Deployment scripts

#### **Task 1.3: Environment Variables & Credentials**
**Priority**: HIGH | **Estimated Time**: 1 day

**Objectives**:
- Secure credential management
- Environment-specific configurations
- API key management
- Database connection security

**Actions**:
1. **Create Environment Files**
   ```bash
   # Environment files to create
   - .env.development
   - .env.staging
   - .env.production
   - .env.example
   ```

2. **Credential Management**
   - Database credentials
   - API keys and secrets
   - OAuth2 client credentials
   - JWT signing keys

3. **Security Configuration**
   - CORS settings for mobile app
   - Rate limiting configuration
   - SSL/TLS settings
   - Security headers

**Deliverables**:
- [ ] Environment configuration files
- [ ] Credential management documentation
- [ ] Security configuration
- [ ] API key setup guide

---

### **Phase 2: Authentication System (Week 2)**

#### **Task 2.1: Professional User Management**
**Priority**: HIGH | **Estimated Time**: 2 days

**Objectives**:
- Implement professional user roles
- Create multi-site user management
- Set up user permissions
- Implement user profile management

**Actions**:
1. **User Role Implementation**
   ```python
   # Professional roles to implement
   USER_ROLES = {
       'F&B_DIRECTOR': 'F&B Director',
       'HEAD_CHEF': 'Head Chef',
       'SOUS_CHEF': 'Sous Chef',
       'CHEF_RD': 'Chef R&D',
       'CDP_COOK': 'CDP/Cook'
   }
   ```

2. **Multi-Site User Management**
   - User-site relationships
   - Role-based site access
   - Site switching functionality
   - User invitation system

3. **Permission System**
   - Django Guardian integration
   - Object-level permissions
   - Role-based access control
   - API endpoint permissions

**Deliverables**:
- [ ] User role models
- [ ] Permission system
- [ ] User management API
- [ ] Role-based access control

#### **Task 2.2: Enhanced Authentication**
**Priority**: HIGH | **Estimated Time**: 2 days

**Objectives**:
- Implement JWT authentication for mobile
- Set up OAuth2 for web access
- Create session management
- Implement biometric authentication support

**Actions**:
1. **JWT Authentication**
   - JWT token generation and validation
   - Refresh token mechanism
   - Token expiration handling
   - Mobile-specific authentication

2. **OAuth2 Implementation**
   - OAuth2 provider setup
   - Client credentials flow
   - Authorization code flow
   - Token introspection

3. **Session Management**
   - Multi-device session handling
   - Session timeout configuration
   - Device management
   - Security event logging

**Deliverables**:
- [ ] JWT authentication system
- [ ] OAuth2 configuration
- [ ] Session management
- [ ] Authentication API endpoints

#### **Task 2.3: API Security & CORS**
**Priority**: MEDIUM | **Estimated Time**: 1 day

**Objectives**:
- Configure CORS for mobile app
- Implement API rate limiting
- Set up security headers
- Create API authentication middleware

**Actions**:
1. **CORS Configuration**
   - Mobile app domain whitelisting
   - Preflight request handling
   - Credential support
   - Development vs production settings

2. **Rate Limiting**
   - API endpoint rate limits
   - User-based rate limiting
   - IP-based rate limiting
   - Rate limit headers

3. **Security Headers**
   - Content Security Policy
   - X-Frame-Options
   - X-Content-Type-Options
   - Strict-Transport-Security

**Deliverables**:
- [ ] CORS configuration
- [ ] Rate limiting setup
- [ ] Security headers
- [ ] API security documentation

---

### **Phase 3: Core API Development (Week 3)**

#### **Task 3.1: Professional API Endpoints**
**Priority**: HIGH | **Estimated Time**: 3 days

**Objectives**:
- Create professional recipe management API
- Implement ingredient management
- Set up shopping list API
- Create supplier management endpoints

**Actions**:
1. **Recipe Management API**
   ```python
   # API endpoints to implement
   - GET /api/v1/recipes/ (list recipes)
   - POST /api/v1/recipes/ (create recipe)
   - GET /api/v1/recipes/{id}/ (get recipe)
   - PUT /api/v1/recipes/{id}/ (update recipe)
   - DELETE /api/v1/recipes/{id}/ (delete recipe)
   - POST /api/v1/recipes/{id}/approve/ (approve recipe)
   - POST /api/v1/recipes/{id}/revert/ (revert recipe)
   ```

2. **Ingredient Management API**
   - Ingredient CRUD operations
   - Ingredient search and filtering
   - Barcode scanning support
   - Supplier integration

3. **Shopping List API**
   - Shopping list management
   - Item addition and removal
   - Supplier grouping
   - Cost calculation

**Deliverables**:
- [ ] Recipe management API
- [ ] Ingredient management API
- [ ] Shopping list API
- [ ] API documentation

#### **Task 3.2: Expense Tracking API**
**Priority**: HIGH | **Estimated Time**: 2 days

**Objectives**:
- Implement invoice management
- Create expense tracking endpoints
- Set up supplier management
- Implement cost variance tracking

**Actions**:
1. **Invoice Management**
   ```python
   # Invoice API endpoints
   - GET /api/v1/invoices/ (list invoices)
   - POST /api/v1/invoices/ (create invoice)
   - GET /api/v1/invoices/{id}/ (get invoice)
   - POST /api/v1/invoices/{id}/approve/ (approve invoice)
   - POST /api/v1/invoices/{id}/match-shopping-list/ (match items)
   ```

2. **Expense Analytics**
   - Supplier spending reports
   - Cost variance analysis
   - Budget tracking
   - Expense trends

3. **Supplier Management**
   - Supplier CRUD operations
   - Performance tracking
   - Contract management
   - Delivery tracking

**Deliverables**:
- [ ] Invoice management API
- [ ] Expense analytics API
- [ ] Supplier management API
- [ ] Cost tracking endpoints

---

### **Phase 4: Testing & Validation (Week 4)**

#### **Task 4.1: Authentication Testing**
**Priority**: HIGH | **Estimated Time**: 2 days

**Objectives**:
- Test authentication flows
- Validate user permissions
- Test API security
- Performance testing

**Actions**:
1. **Authentication Flow Testing**
   - Login/logout testing
   - Token validation
   - Session management
   - Multi-device testing

2. **Permission Testing**
   - Role-based access testing
   - Object-level permission testing
   - API endpoint security
   - Unauthorized access testing

3. **Performance Testing**
   - API response times
   - Database query optimization
   - Concurrent user testing
   - Load testing

**Deliverables**:
- [ ] Authentication test suite
- [ ] Permission test cases
- [ ] Performance benchmarks
- [ ] Security audit results

#### **Task 4.2: Integration Testing**
**Priority**: MEDIUM | **Estimated Time**: 2 days

**Objectives**:
- Test database migrations
- Validate API integrations
- Test mobile app connectivity
- End-to-end testing

**Actions**:
1. **Database Integration**
   - Migration testing
   - Data integrity validation
   - Backup/restore testing
   - Performance optimization

2. **API Integration**
   - Endpoint connectivity
   - Data serialization
   - Error handling
   - Response validation

3. **Mobile App Integration**
   - API connectivity testing
   - Authentication flow testing
   - Data synchronization
   - Offline capability testing

**Deliverables**:
- [ ] Integration test suite
- [ ] Database migration tests
- [ ] API integration tests
- [ ] Mobile connectivity tests

---

## 🛠️ **TECHNICAL IMPLEMENTATION**

### **Database Schema Extensions**

#### **New Models**
```python
# Organization and Site Management
class Organization(models.Model):
    name = models.CharField(max_length=255)
    type = models.CharField(max_length=50, choices=ORG_TYPES)
    created_at = models.DateTimeField(auto_now_add=True)

class Site(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    address = models.TextField()
    timezone = models.CharField(max_length=50)
    currency = models.CharField(max_length=3)

# Professional User Management
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    role = models.CharField(max_length=50, choices=USER_ROLES)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    sites = models.ManyToManyField(Site)

# Expense Tracking
class Invoice(models.Model):
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE)
    invoice_number = models.CharField(max_length=100)
    invoice_date = models.DateField()
    total_amount = models.DecimalField(max_digits=14, decimal_places=4)
    status = models.CharField(max_length=20, choices=INVOICE_STATUS)

# Production Planning
class ProductionBatch(models.Model):
    recipe_version = models.ForeignKey(RecipeVersion, on_delete=models.CASCADE)
    site = models.ForeignKey(Site, on_delete=models.CASCADE)
    planned_quantity = models.DecimalField(max_digits=14, decimal_places=4)
    actual_quantity = models.DecimalField(max_digits=14, decimal_places=4, null=True)
    production_date = models.DateField()
```

### **API Configuration**

#### **Django REST Framework Setup**
```python
# settings.py
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'oauth2_provider.contrib.rest_framework.OAuth2Authentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
}
```

#### **CORS Configuration**
```python
# CORS settings for mobile app
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",  # React Native development
    "exp://localhost:19000",  # Expo development
    "https://your-mobile-app.com",  # Production mobile app
]

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_ALL_ORIGINS = False  # Only in development
```

### **Docker Configuration**

#### **Docker Compose**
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
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: .
    environment:
      - DATABASE_URL=postgresql://zintli_user:${DB_PASSWORD}@db:5432/zintli
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
    ports:
      - "8000:8000"
    volumes:
      - ./mediafiles:/app/mediafiles
      - ./staticfiles:/app/staticfiles

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend

volumes:
  postgres_data:
```

---

## 📊 **SUCCESS METRICS**

### **Technical Metrics**
- [ ] **Database Migration**: 100% data preservation
- [ ] **API Response Time**: < 200ms for 95% of requests
- [ ] **Authentication Success Rate**: > 99.9%
- [ ] **Test Coverage**: > 90% for authentication code
- [ ] **Security**: Zero critical vulnerabilities

### **Functional Metrics**
- [ ] **User Role Management**: All 5 professional roles implemented
- [ ] **Multi-Site Support**: Users can switch between sites
- [ ] **API Endpoints**: All 50+ endpoints functional
- [ ] **Mobile Connectivity**: React Native app connects successfully
- [ ] **Data Integrity**: All existing data preserved

### **Performance Metrics**
- [ ] **Database Queries**: < 10 queries per API request
- [ ] **Memory Usage**: < 512MB per container
- [ ] **CPU Usage**: < 50% under normal load
- [ ] **Response Time**: < 100ms for authentication
- [ ] **Concurrent Users**: Support 100+ simultaneous users

---

## 🚀 **DEPLOYMENT STRATEGY**

### **Development Environment**
1. **Local Development Setup**
   - Docker Compose for local development
   - Hot reloading for backend changes
   - Database seeding with test data
   - API documentation with Swagger

2. **Testing Environment**
   - Automated testing pipeline
   - Integration testing
   - Performance testing
   - Security scanning

### **Production Deployment**
1. **Container Orchestration**
   - Docker Swarm or Kubernetes
   - Load balancing
   - Auto-scaling
   - Health monitoring

2. **Database Management**
   - PostgreSQL clustering
   - Backup automation
   - Disaster recovery
   - Performance monitoring

3. **Security**
   - SSL/TLS termination
   - API rate limiting
   - Security headers
   - Regular security audits

---

## 📋 **RISK MITIGATION**

### **Technical Risks**
1. **Data Migration Risks**
   - **Mitigation**: Comprehensive backup and rollback procedures
   - **Testing**: Extensive migration testing in staging environment

2. **API Compatibility Risks**
   - **Mitigation**: Versioned API endpoints
   - **Testing**: Backward compatibility testing

3. **Performance Risks**
   - **Mitigation**: Load testing and optimization
   - **Monitoring**: Real-time performance monitoring

### **Business Risks**
1. **User Adoption Risks**
   - **Mitigation**: Gradual rollout with user training
   - **Support**: Comprehensive documentation and support

2. **Data Security Risks**
   - **Mitigation**: Security best practices and audits
   - **Compliance**: GDPR and industry compliance

---

## 📅 **TIMELINE SUMMARY**

| Week | Phase | Key Deliverables | Status |
|------|-------|------------------|--------|
| 1 | Database & Infrastructure | Database schema, Docker setup, Environment config | 🔄 |
| 2 | Authentication System | User management, JWT auth, API security | ⏳ |
| 3 | Core API Development | Professional APIs, Expense tracking, Supplier management | ⏳ |
| 4 | Testing & Validation | Test suites, Integration testing, Performance validation | ⏳ |

**Total Estimated Time**: 4 weeks  
**Team Size**: 2-3 developers  
**Critical Path**: Database migration → Authentication → API development → Testing

---

## 🎯 **NEXT STEPS**

### **Immediate Actions (Week 1)**
1. **Start Database Migration** - Begin with schema design and migration scripts
2. **Set Up Docker Environment** - Create development and production containers
3. **Configure Environment** - Set up credentials and environment variables

### **Week 2 Preparation**
1. **Review Authentication Requirements** - Finalize user roles and permissions
2. **Prepare API Specifications** - Define all API endpoints and data models
3. **Set Up Testing Framework** - Prepare test infrastructure

### **Long-term Planning**
1. **Mobile App Integration** - Prepare for React Native app connectivity
2. **Performance Optimization** - Plan for scalability and performance
3. **Security Hardening** - Implement comprehensive security measures

This plan provides a comprehensive roadmap for implementing authentication and core migration for Zintli's professional F&B operations system, following brownfield development best practices while ensuring data integrity and system reliability.



