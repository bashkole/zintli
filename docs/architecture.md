# Zintli Fullstack Architecture Document

## Introduction

This document outlines the complete fullstack architecture for Zintli Foundation and Core Infrastructure, including backend systems, frontend implementation, and their integration. It serves as the single source of truth for AI-driven development, ensuring consistency across the entire technology stack.

This unified approach combines what would traditionally be separate backend and frontend architecture documents, streamlining the development process for modern fullstack applications where these concerns are increasingly intertwined.

### Starter Template or Existing Project

Based on the specification, this is a greenfield project with no existing starter templates. The project will use:
- Monorepo structure with separate packages for mobile, web, and backend
- React Native for mobile applications
- React.js for web application  
- Node.js/Express.js for backend
- PostgreSQL and Redis for data storage

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|---------|
| 2025-01-27 | 1.0 | Initial architecture creation | Winston (Architect) |

## Network & Port Matrix

| Component | Description | Default Port(s) | Communication Notes |
| --- | --- | --- | --- |
| API Server (`api`) | Node/Express application handling `ai/v1` routes | `3000` (HTTP) | Bound locally; reverse proxy terminates TLS. Swagger available at `/api-docs`. |
| Admin Web (`web`) | React/Next admin shell | `3001` (HTTP) | Consumes API via `API_URL` env (defaults to `http://localhost:3000/ai/v1`). |
| React Native Metro | Development bundler for mobile | `19000` (HTTP), `19001` (WS) | Proxies API traffic to port `3000`; ensure Metro `.env` mirrors API base URL. |
| Legacy Django (`legacy-django`) | Historic supermarket/auth service | `8000` (internal) | Runs inside Docker; exposed externally only through legacy proxy. |
| Legacy Proxy (`legacy-api`) | Public bridge to Django service | `18080` (HTTP) | `LEGACY_API_BASE_URL` defaults to `http://217.154.113.94:18080`. Only background syncs should touch it. |
| PostgreSQL | Primary relational datastore | `5432` (TCP) | Connections managed via `DATABASE_URL`. No direct public exposure. |
| Redis | Cache + job coordination | `6379` (TCP) | Access controlled via `REDIS_URL`/`REDIS_PASSWORD`. |

**Port Governance Rules**
- `.env.example`, mobile config (`mobile/src/config/api.ts`), and server config (`api/src/config/config.ts`) must reference the same port assignments.
- Introducing a new port requires updating this table, the constitution, and notifying platform operators.
- Deploy pipelines run a “port drift” check comparing infrastructure manifests, client configs, and environment files.

## High Level Architecture

### Technical Summary

Zintli Foundation and Core Infrastructure implements a mobile-first, full-stack architecture using a monorepo structure with React Native mobile apps, React.js web application, and Node.js/Express.js backend services. The system uses PostgreSQL for primary data storage with Redis caching, deployed via Docker containers on VPS with JWT-based authentication supporting 6-month sessions and 30-day refresh tokens. The architecture supports small-scale operations (<1,000 recipes per organization, <100 concurrent users) with optimistic locking for concurrent operations and hierarchical multi-location access control.

### Platform and Infrastructure Choice

**Platform:** VPS + Docker
**Key Services:** Docker containers, PostgreSQL, Redis, Nginx
**Deployment Host and Regions:** Single VPS initially, expandable to multiple regions

### Repository Structure

**Structure:** Monorepo with shared packages
**Monorepo Tool:** npm workspaces (simple, no additional tooling needed)
**Package Organization:** apps/ (mobile, web, api), packages/ (shared, ui, config)

### High Level Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        MA[Mobile App<br/>React Native]
        WA[Web App<br/>React.js]
    end
    
    subgraph "API Gateway"
        NG[Nginx<br/>Reverse Proxy]
    end
    
    subgraph "Backend Services"
        API[API Server<br/>Node.js/Express]
        AUTH[Auth Service<br/>JWT + Refresh]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL<br/>Primary DB)]
        RD[(Redis<br/>Cache & Sessions)]
    end
    
    subgraph "Infrastructure"
        DOCKER[Docker Containers]
        VPS[VPS Host]
    end
    
    MA --> NG
    WA --> NG
    NG --> API
    API --> AUTH
    API --> PG
    API --> RD
    AUTH --> RD
    
    DOCKER --> VPS
    API --> DOCKER
    PG --> DOCKER
    RD --> DOCKER
```

### Architectural Patterns

- **Mobile-First Architecture:** Touch-optimized interfaces for kitchen environments - _Rationale:_ Constitution mandates mobile-first approach for food service professionals
- **Monorepo Pattern:** Shared code between mobile, web, and backend - _Rationale:_ Enables code sharing between React Native and React.js applications
- **JWT Authentication:** Stateless authentication with refresh tokens - _Rationale:_ Mobile-first approach requires stateless auth with long-lived sessions
- **Repository Pattern:** Abstract data access logic - _Rationale:_ Enables testing and future database migration flexibility
- **API Gateway Pattern:** Single entry point for all API calls - _Rationale:_ Centralized auth, rate limiting, and monitoring
- **Optimistic Locking:** Conflict resolution for concurrent operations - _Rationale:_ Specification requires optimistic locking with user notification

## Tech Stack

| Category | Technology | Version | Purpose | Rationale |
|----------|------------|---------|---------|-----------|
| Frontend Language | TypeScript | 5.0+ | Type safety across mobile and web | Constitution requires data integrity, TypeScript provides compile-time safety |
| Frontend Framework | React Native | 0.72+ | Mobile-first native apps | Constitution mandates mobile-first approach for kitchen environments |
| UI Component Library | React Native Elements | 4.0+ | Touch-optimized mobile components | Kitchen environments require large, easily tappable elements |
| State Management | Redux Toolkit | 2.0+ | Predictable state management | Complex multi-location state requires centralized management |
| Backend Language | TypeScript | 5.0+ | Full-stack type safety | Shared types between frontend and backend |
| Backend Framework | Express.js | 4.18+ | Lightweight Node.js framework | Constitution choice over FastAPI for JavaScript consistency |
| API Style | REST | - | Simple, mobile-friendly APIs | JWT authentication works well with REST, easier mobile integration |
| Database | PostgreSQL | 15+ | Relational data with ACID compliance | Multi-location hierarchical data requires relational integrity |
| Cache | Redis | 7.0+ | Session storage and caching | JWT refresh tokens and session management |
| File Storage | Local Filesystem | - | Simple file storage for MVP | VPS approach allows local storage, can migrate to S3 later |
| Authentication | JWT + Refresh | - | Stateless mobile authentication | Specification requires 6-month JWT, 30-day refresh tokens |
| Frontend Testing | Jest + React Native Testing Library | Latest | Component and integration testing | Constitution requires test-first development |
| Backend Testing | Jest + Supertest | Latest | API and service testing | Test-first development mandate |
| E2E Testing | Detox | Latest | Mobile E2E testing | Mobile-first approach requires mobile E2E testing |
| Build Tool | Metro | Latest | React Native bundler | React Native's official bundler |
| Bundler | Webpack | 5.0+ | Web application bundling | React.js web app bundling |
| IaC Tool | Docker Compose | 2.0+ | Container orchestration | VPS deployment with Docker containers |
| CI/CD | GitHub Actions | - | Automated testing and deployment | Free CI/CD for open source, integrates with GitHub |
| Monitoring | Winston + Morgan | Latest | Application logging | Simple logging for VPS deployment |
| Logging | Winston | Latest | Structured logging | Constitution requires audit logging |
| CSS Framework | Styled Components | 6.0+ | Component styling | React Native compatible styling solution |

## Data Models

### User Model
**Purpose:** Represents a food service professional with authentication credentials, role, and location assignments

**Key Attributes:**
- id: string (UUID) - Unique user identifier
- email: string - Authentication email address
- passwordHash: string - Encrypted password
- firstName: string - User's first name
- lastName: string - User's last name
- role: UserRole - User's permission level
- organizationId: string - Organization the user belongs to
- locationIds: string[] - Locations user has access to
- isActive: boolean - Account status
- createdAt: Date - Account creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  locationIds: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

enum UserRole {
  OPERATIONS_MANAGER = 'operations_manager',
  PROCUREMENT_TEAM = 'procurement_team',
  LOCATION_MANAGER = 'location_manager'
}
```

**Relationships:**
- Belongs to one Organization
- Can be assigned to multiple Locations within organization
- Has exactly one Role

### Organization Model
**Purpose:** Represents a company or business entity that can have multiple locations

**Key Attributes:**
- id: string (UUID) - Unique organization identifier
- name: string - Organization name
- description: string - Organization description
- isActive: boolean - Organization status
- createdAt: Date - Organization creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface Organization {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

**Relationships:**
- Contains one or more Locations
- Has multiple Users

### Location Model
**Purpose:** Represents a physical site or facility within an organization

**Key Attributes:**
- id: string (UUID) - Unique location identifier
- name: string - Location name
- address: string - Physical address
- organizationId: string - Parent organization
- isActive: boolean - Location status
- createdAt: Date - Location creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface Location {
  id: string;
  name: string;
  address: string;
  organizationId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

**Relationships:**
- Belongs to one Organization
- Can have multiple Users assigned
- Can have multiple Recipes (optional location-specific recipes)

### Recipe Model
**Purpose:** Represents a cooking recipe with ingredients, instructions, costing, and pricing information

**Key Attributes:**
- id: string (UUID) - Unique recipe identifier
- name: string - Recipe name
- description: string - Recipe description
- ingredients: RecipeIngredient[] - List of ingredients with quantities and costs
- instructions: string[] - Step-by-step instructions
- costing: number - Total recipe cost in dollars
- salePrice: number - Recipe sale price in dollars
- yield: number - Number of servings/portions
- organizationId: string - Organization that owns the recipe
- locationId?: string - Optional location assignment
- createdBy: string - User who created the recipe
- version: number - Recipe version for optimistic locking
- isActive: boolean - Recipe status
- createdAt: Date - Recipe creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface Recipe {
  id: string;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  instructions: string[];
  costing: number;
  salePrice: number;
  yield: number;
  organizationId: string;
  locationId?: string;
  createdBy: string;
  version: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
  unit: string;
  cost: number;
  notes?: string;
}
```

**Relationships:**
- Belongs to one Organization
- Optionally assigned to one Location
- Created by one User
- Uses optimistic locking (version field)

### Ingredient Model
**Purpose:** Represents a raw ingredient with equivalents, form factors, and supplier information

**Key Attributes:**
- id: string (UUID) - Unique ingredient identifier
- name: string - Ingredient name
- description: string - Ingredient description
- category: string - Ingredient category
- preferredUnit: string - Preferred unit of measurement
- equivalents: IngredientEquivalent[] - Unit conversion equivalents
- formFactors: IngredientFormFactor[] - Available packaging sizes
- currentPrice: number - Current market price per preferred unit
- organizationId: string - Organization that owns the ingredient
- isActive: boolean - Ingredient status
- createdAt: Date - Ingredient creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface Ingredient {
  id: string;
  name: string;
  description: string;
  category: string;
  preferredUnit: string;
  equivalents: IngredientEquivalent[];
  formFactors: IngredientFormFactor[];
  currentPrice: number;
  organizationId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface IngredientEquivalent {
  id: string;
  ingredientId: string;
  fromUnit: string;
  toUnit: string;
  conversionFactor: number;
  isActive: boolean;
}

interface IngredientFormFactor {
  id: string;
  ingredientId: string;
  size: number;
  unit: string;
  description: string;
  isActive: boolean;
}
```

**Relationships:**
- Belongs to one Organization
- Linked to Suppliers via SupplierIngredient
- Has multiple Equivalents and FormFactors

### Supplier Model
**Purpose:** Represents a supplier with contact information, location accounts, and performance tracking

**Key Attributes:**
- id: string (UUID) - Unique supplier identifier
- name: string - Supplier company name
- contactPerson: string - Primary contact person
- email: string - Contact email
- phone: string - Contact phone
- address: string - Supplier address
- organizationId: string - Organization that manages this supplier
- accounts: SupplierAccount[] - Location-specific accounts
- isActive: boolean - Supplier status
- createdAt: Date - Supplier creation timestamp
- updatedAt: Date - Last update timestamp

**TypeScript Interface:**
```typescript
interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  organizationId: string;
  accounts: SupplierAccount[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface SupplierAccount {
  id: string;
  supplierId: string;
  locationId: string;
  accountNumber: string;
  creditTerms: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

**Relationships:**
- Belongs to one Organization
- Has multiple SupplierAccounts (one per Location)
- Linked to Ingredients via SupplierIngredient

### SupplierIngredient Model
**Purpose:** Links suppliers to ingredients with pricing, form factors, and availability

**Key Attributes:**
- id: string (UUID) - Unique relationship identifier
- supplierId: string - Supplier reference
- ingredientId: string - Ingredient reference
- formFactorId: string - Specific form factor being sold
- price: number - Supplier's price for this form factor
- unit: string - Unit of measurement for this price
- quantity: number - Quantity in the form factor (e.g., 24 for 24x250ml)
- unitPrice: number - Price per individual unit (e.g., 0.5 for 250ml unit)
- isAvailable: boolean - Current availability
- lastUpdated: Date - Last price update timestamp

**TypeScript Interface:**
```typescript
interface SupplierIngredient {
  id: string;
  supplierId: string;
  ingredientId: string;
  formFactorId: string;
  price: number;
  unit: string;
  quantity: number;
  unitPrice: number;
  isAvailable: boolean;
  lastUpdated: Date;
}
```

**Relationships:**
- Links Supplier to Ingredient with specific FormFactor pricing

## API Specification

Based on the REST API choice from the tech stack, here's the OpenAPI 3.0 specification for the Foundation and Core Infrastructure:

**REST API Specification:**

```yaml
openapi: 3.0.0
info:
  title: Zintli Foundation API
  version: 1.0.0
  description: Foundation and Core Infrastructure API for Zintli food service management platform
servers:
  - url: https://api.zintli.app/v1
    description: Production API server
  - url: https://staging-api.zintli.app/v1
    description: Staging API server
  - url: http://localhost:3000/api/v1
    description: Local development server

paths:
  # Authentication endpoints
  /auth/register:
    post:
      summary: Register new user
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                  format: email
                password:
                  type: string
                  minLength: 8
                firstName:
                  type: string
                lastName:
                  type: string
                organizationId:
                  type: string
      responses:
        '201':
          description: User created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
        '400':
          description: Validation error
        '409':
          description: Email already exists

  /auth/login:
    post:
      summary: Login user
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                  format: email
                password:
                  type: string
      responses:
        '200':
          description: Login successful
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
        '401':
          description: Invalid credentials

  /auth/refresh:
    post:
      summary: Refresh JWT token
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                refreshToken:
                  type: string
      responses:
        '200':
          description: Token refreshed successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'

  # User management endpoints
  /users:
    get:
      summary: Get users (organization scope)
      security:
        - bearerAuth: []
      parameters:
        - name: locationId
          in: query
          schema:
            type: string
        - name: role
          in: query
          schema:
            type: string
            enum: [operations_manager, procurement_team, location_manager]
      responses:
        '200':
          description: List of users
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/User'

  /users/{userId}:
    get:
      summary: Get user by ID
      security:
        - bearerAuth: []
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: User details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'

    put:
      summary: Update user
      security:
        - bearerAuth: []
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserUpdate'
      responses:
        '200':
          description: User updated successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'

  # Organization and Location endpoints
  /organizations:
    get:
      summary: Get user's organization
      security:
        - bearerAuth: []
      responses:
        '200':
          description: Organization details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Organization'

  /locations:
    get:
      summary: Get locations (organization scope)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: List of locations
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Location'

    post:
      summary: Create new location
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LocationCreate'
      responses:
        '201':
          description: Location created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Location'

  # Recipe endpoints
  /recipes:
    get:
      summary: Get recipes (organization scope)
      security:
        - bearerAuth: []
      parameters:
        - name: locationId
          in: query
          schema:
            type: string
        - name: search
          in: query
          schema:
            type: string
        - name: category
          in: query
          schema:
            type: string
      responses:
        '200':
          description: List of recipes
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Recipe'

    post:
      summary: Create new recipe
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RecipeCreate'
      responses:
        '201':
          description: Recipe created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Recipe'

  /recipes/{recipeId}:
    get:
      summary: Get recipe by ID
      security:
        - bearerAuth: []
      parameters:
        - name: recipeId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Recipe details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Recipe'

    put:
      summary: Update recipe (optimistic locking)
      security:
        - bearerAuth: []
      parameters:
        - name: recipeId
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RecipeUpdate'
      responses:
        '200':
          description: Recipe updated successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Recipe'
        '409':
          description: Version conflict (optimistic locking)

    delete:
      summary: Delete recipe
      security:
        - bearerAuth: []
      parameters:
        - name: recipeId
          in: path
          required: true
          schema:
            type: string
      responses:
        '204':
          description: Recipe deleted successfully

  # Ingredient endpoints
  /ingredients:
    get:
      summary: Get ingredients (organization scope)
      security:
        - bearerAuth: []
      parameters:
        - name: search
          in: query
          schema:
            type: string
        - name: category
          in: query
          schema:
            type: string
      responses:
        '200':
          description: List of ingredients
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Ingredient'

    post:
      summary: Create new ingredient
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/IngredientCreate'
      responses:
        '201':
          description: Ingredient created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Ingredient'

  # Supplier endpoints
  /suppliers:
    get:
      summary: Get suppliers (organization scope)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: List of suppliers
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Supplier'

    post:
      summary: Create new supplier
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupplierCreate'
      responses:
        '201':
          description: Supplier created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Supplier'

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

  schemas:
    AuthResponse:
      type: object
      properties:
        accessToken:
          type: string
        refreshToken:
          type: string
        expiresIn:
          type: integer
        user:
          $ref: '#/components/schemas/User'

    User:
      type: object
      properties:
        id:
          type: string
        email:
          type: string
        firstName:
          type: string
        lastName:
          type: string
        role:
          type: string
          enum: [operations_manager, procurement_team, location_manager]
        organizationId:
          type: string
        locationIds:
          type: array
          items:
            type: string
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    UserUpdate:
      type: object
      properties:
        firstName:
          type: string
          nullable: true
        lastName:
          type: string
          nullable: true
        locationIds:
          type: array
          items:
            type: string
        isActive:
          type: boolean

    Organization:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        description:
          type: string
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    Location:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        address:
          type: string
        organizationId:
          type: string
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    LocationCreate:
      type: object
      required: [name, address]
      properties:
        name:
          type: string
        address:
          type: string

    Recipe:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        description:
          type: string
        ingredients:
          type: array
          items:
            $ref: '#/components/schemas/RecipeIngredient'
        instructions:
          type: array
          items:
            type: string
        costing:
          type: number
        salePrice:
          type: number
        yield:
          type: number
        organizationId:
          type: string
        locationId:
          type: string
          nullable: true
        createdBy:
          type: string
        version:
          type: integer
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    RecipeIngredient:
      type: object
      properties:
        ingredientId:
          type: string
        quantity:
          type: number
        unit:
          type: string
        cost:
          type: number
        notes:
          type: string

    RecipeCreate:
      type: object
      required: [name, ingredients, instructions, yield]
      properties:
        name:
          type: string
        description:
          type: string
        ingredients:
          type: array
          items:
            $ref: '#/components/schemas/RecipeIngredient'
        instructions:
          type: array
          items:
            type: string
        salePrice:
          type: number
        yield:
          type: number
        locationId:
          type: string

    RecipeUpdate:
      type: object
      required: [version]
      properties:
        name:
          type: string
        description:
          type: string
        ingredients:
          type: array
          items:
            $ref: '#/components/schemas/RecipeIngredient'
        instructions:
          type: array
          items:
            type: string
        salePrice:
          type: number
        yield:
          type: number
        locationId:
          type: string
        version:
          type: integer

    Ingredient:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        description:
          type: string
        category:
          type: string
        preferredUnit:
          type: string
        equivalents:
          type: array
          items:
            $ref: '#/components/schemas/IngredientEquivalent'
        formFactors:
          type: array
          items:
            $ref: '#/components/schemas/IngredientFormFactor'
        currentPrice:
          type: number
        organizationId:
          type: string
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    IngredientEquivalent:
      type: object
      properties:
        id:
          type: string
        ingredientId:
          type: string
        fromUnit:
          type: string
        toUnit:
          type: string
        conversionFactor:
          type: number
        isActive:
          type: boolean

    IngredientFormFactor:
      type: object
      properties:
        id:
          type: string
        ingredientId:
          type: string
        size:
          type: number
        unit:
          type: string
        description:
          type: string
        isActive:
          type: boolean

    IngredientCreate:
      type: object
      required: [name, category, preferredUnit]
      properties:
        name:
          type: string
        description:
          type: string
        category:
          type: string
        preferredUnit:
          type: string
        equivalents:
          type: array
          items:
            $ref: '#/components/schemas/IngredientEquivalent'
        formFactors:
          type: array
          items:
            $ref: '#/components/schemas/IngredientFormFactor'

    Supplier:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        contactPerson:
          type: string
        email:
          type: string
        phone:
          type: string
        address:
          type: string
        organizationId:
          type: string
        accounts:
          type: array
          items:
            $ref: '#/components/schemas/SupplierAccount'
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    SupplierAccount:
      type: object
      properties:
        id:
          type: string
        supplierId:
          type: string
        locationId:
          type: string
        accountNumber:
          type: string
        creditTerms:
          type: string
        isActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    SupplierCreate:
      type: object
      required: [name, contactPerson, email]
      properties:
        name:
          type: string
        contactPerson:
          type: string
        email:
          type: string
        phone:
          type: string
        address:
          type: string
        accounts:
          type: array
          items:
            $ref: '#/components/schemas/SupplierAccount'
```

## Components

### Authentication Service
**Responsibility:** Handles user authentication, JWT token management, and session validation

**Key Interfaces:**
- POST /auth/register - User registration
- POST /auth/login - User login
- POST /auth/refresh - Token refresh
- GET /auth/validate - Token validation

**Dependencies:** User Service, Redis (session storage)

**Technology Stack:** Express.js middleware, JWT library, bcrypt for password hashing

### User Management Service
**Responsibility:** Manages user profiles, roles, and organization assignments

**Key Interfaces:**
- GET /users - List users with filtering
- GET /users/{id} - Get user details
- PUT /users/{id} - Update user profile
- POST /users/{id}/locations - Assign user to locations

**Dependencies:** Authentication Service, Organization Service

**Technology Stack:** Express.js routes, PostgreSQL queries, role-based middleware

### Organization Service
**Responsibility:** Manages organizations, locations, and hierarchical access control

**Key Interfaces:**
- GET /organizations - Get user's organization
- GET /locations - List organization locations
- POST /locations - Create new location
- PUT /locations/{id} - Update location

**Dependencies:** User Management Service

**Technology Stack:** Express.js routes, PostgreSQL with hierarchical queries

### Recipe Service
**Responsibility:** Manages recipe CRUD operations, costing calculations, and version control

**Key Interfaces:**
- GET /recipes - List recipes with search/filter
- POST /recipes - Create new recipe
- PUT /recipes/{id} - Update recipe (optimistic locking)
- DELETE /recipes/{id} - Delete recipe
- GET /recipes/{id}/costing - Calculate recipe cost

**Dependencies:** Ingredient Service, Organization Service

**Technology Stack:** Express.js routes, PostgreSQL with complex queries, optimistic locking

### Ingredient Service
**Responsibility:** Manages ingredient catalog, equivalents, form factors, and pricing

**Key Interfaces:**
- GET /ingredients - List ingredients with search
- POST /ingredients - Create new ingredient
- PUT /ingredients/{id} - Update ingredient
- GET /ingredients/{id}/equivalents - Get unit conversions
- GET /ingredients/{id}/form-factors - Get packaging options

**Dependencies:** Supplier Service

**Technology Stack:** Express.js routes, PostgreSQL with complex relationships

### Supplier Service
**Responsibility:** Manages supplier information, accounts, and ingredient pricing

**Key Interfaces:**
- GET /suppliers - List suppliers
- POST /suppliers - Create new supplier
- PUT /suppliers/{id} - Update supplier
- GET /suppliers/{id}/ingredients - Get supplier ingredient pricing
- POST /suppliers/{id}/accounts - Add location account

**Dependencies:** Organization Service

**Technology Stack:** Express.js routes, PostgreSQL with junction tables

### Mobile App (React Native)
**Responsibility:** Mobile-first user interface for kitchen environments

**Key Interfaces:**
- Authentication screens (login, register)
- Recipe management (create, edit, view)
- Ingredient catalog (search, browse)
- Supplier directory (contact, pricing)
- Location switching

**Dependencies:** API Client Service, State Management

**Technology Stack:** React Native, TypeScript, Redux Toolkit, React Navigation

### Web App (React.js)
**Responsibility:** Administrative interface for management and reporting

**Key Interfaces:**
- User management dashboard
- Organization settings
- Recipe analytics
- Supplier performance
- System administration

**Dependencies:** API Client Service, State Management

**Technology Stack:** React.js, TypeScript, Redux Toolkit, React Router

### API Client Service
**Responsibility:** Centralized API communication with error handling and caching

**Key Interfaces:**
- HTTP client with JWT token management
- Request/response interceptors
- Error handling and retry logic
- Offline data synchronization

**Dependencies:** Authentication Service

**Technology Stack:** Axios, React Query, AsyncStorage (mobile)

### State Management Service
**Responsibility:** Centralized state management across mobile and web

**Key Interfaces:**
- User state (authentication, profile)
- Recipe state (list, current, editing)
- Organization state (locations, permissions)
- Cache state (offline data)

**Dependencies:** API Client Service

**Technology Stack:** Redux Toolkit, Redux Persist, React Query

### Database Service
**Responsibility:** Data persistence, queries, and transactions

**Key Interfaces:**
- User CRUD operations
- Recipe CRUD with versioning
- Ingredient CRUD with relationships
- Supplier CRUD with accounts
- Complex queries and joins

**Dependencies:** None (lowest level)

**Technology Stack:** PostgreSQL, Prisma ORM, Redis for caching

## External APIs

### Nutritional Database API
**Purpose:** Provide accurate nutritional information for ingredients and recipe analysis

**Documentation:** https://fdc.nal.usda.gov/api-guide.html
**Base URL(s):** https://api.nal.usda.gov/fdc/v1/
**Authentication:** API Key
**Rate Limits:** 1,000 requests per hour

**Key Endpoints Used:**
- `GET /foods/search` - Search for ingredient nutritional data
- `GET /food/{fdcId}` - Get detailed nutritional information

**Integration Notes:** Required for nutritional analysis compliance. API provides comprehensive USDA nutritional database for accurate recipe nutritional calculations.

### Email Service API
**Purpose:** Send password reset emails, notifications, and system alerts

**Documentation:** https://docs.sendgrid.com/api-reference
**Base URL(s):** https://api.sendgrid.com/v3/
**Authentication:** API Key
**Rate Limits:** 100 emails per day (free tier)

**Key Endpoints Used:**
- `POST /mail/send` - Send transactional emails
- `POST /templates` - Manage email templates

**Integration Notes:** Essential for user account management and system notifications. SendGrid provides reliable email delivery with good deliverability rates.

### File Storage API (Future)
**Purpose:** Store recipe images, supplier documents, and user uploads

**Documentation:** https://docs.aws.amazon.com/s3/
**Base URL(s):** https://s3.amazonaws.com/
**Authentication:** AWS IAM
**Rate Limits:** Based on AWS pricing

**Key Endpoints Used:**
- `PUT /{bucket}/{key}` - Upload files
- `GET /{bucket}/{key}` - Download files
- `DELETE /{bucket}/{key}` - Delete files

**Integration Notes:** Not required for MVP but planned for future recipe image uploads and document management. AWS S3 provides scalable file storage.

## Core Workflows

### User Authentication Flow
```mermaid
sequenceDiagram
    participant U as User
    participant MA as Mobile App
    participant API as API Gateway
    participant AUTH as Auth Service
    participant DB as Database
    participant CACHE as Redis Cache

    U->>MA: Enter credentials
    MA->>API: POST /auth/login
    API->>AUTH: Validate credentials
    AUTH->>DB: Query user by email
    DB-->>AUTH: User data
    AUTH->>AUTH: Verify password hash
    AUTH->>AUTH: Generate JWT + refresh token
    AUTH->>CACHE: Store refresh token
    AUTH-->>API: Auth response
    API-->>MA: JWT + refresh token
    MA->>MA: Store tokens securely
    MA-->>U: Login successful
```

### Recipe Creation Flow
```mermaid
sequenceDiagram
    participant U as User
    participant MA as Mobile App
    participant API as API Gateway
    participant RECIPE as Recipe Service
    participant ING as Ingredient Service
    participant DB as Database

    U->>MA: Create new recipe
    MA->>API: POST /recipes
    API->>RECIPE: Process recipe creation
    RECIPE->>ING: Validate ingredients
    ING->>DB: Check ingredient availability
    DB-->>ING: Ingredient data
    ING-->>RECIPE: Validated ingredients
    RECIPE->>RECIPE: Calculate recipe costing
    RECIPE->>DB: Save recipe with version
    DB-->>RECIPE: Recipe saved
    RECIPE-->>API: Recipe created
    API-->>MA: Recipe response
    MA-->>U: Recipe created successfully
```

### Multi-Location Access Flow
```mermaid
sequenceDiagram
    participant U as User
    participant MA as Mobile App
    participant API as API Gateway
    participant ORG as Organization Service
    participant USER as User Service
    participant DB as Database

    U->>MA: Switch location
    MA->>API: GET /locations
    API->>ORG: Get user's locations
    ORG->>USER: Check user permissions
    USER->>DB: Query user location access
    DB-->>USER: User location permissions
    USER-->>ORG: Authorized locations
    ORG-->>API: Location list
    API-->>MA: Available locations
    MA->>MA: Update location context
    MA-->>U: Location switched
```

### Recipe Cost Calculation Flow
```mermaid
sequenceDiagram
    participant RECIPE as Recipe Service
    participant ING as Ingredient Service
    participant SUP as Supplier Service
    participant DB as Database
    participant CACHE as Redis Cache

    RECIPE->>ING: Get ingredient costs
    ING->>SUP: Query supplier pricing
    SUP->>DB: Get supplier ingredient prices
    DB-->>SUP: Pricing data
    SUP-->>ING: Current prices
    ING->>ING: Calculate unit costs
    ING-->>RECIPE: Ingredient costs
    RECIPE->>RECIPE: Calculate total recipe cost
    RECIPE->>CACHE: Cache calculated cost
    RECIPE-->>RECIPE: Return total cost
```

### Optimistic Locking Conflict Resolution
```mermaid
sequenceDiagram
    participant U1 as User 1
    participant U2 as User 2
    participant MA as Mobile App
    participant API as API Gateway
    participant RECIPE as Recipe Service
    participant DB as Database

    U1->>MA: Edit recipe (version 1)
    U2->>MA: Edit recipe (version 1)
    MA->>API: PUT /recipes/{id} (version 1)
    API->>RECIPE: Update recipe
    RECIPE->>DB: Check current version
    DB-->>RECIPE: Version 2 (updated by U2)
    RECIPE-->>API: Version conflict (409)
    API-->>MA: Conflict error
    MA->>MA: Fetch latest version
    MA->>API: GET /recipes/{id}
    API->>RECIPE: Get current recipe
    RECIPE->>DB: Query recipe
    DB-->>RECIPE: Latest recipe data
    RECIPE-->>API: Current recipe
    API-->>MA: Updated recipe
    MA-->>U1: Show conflict resolution
```

## Database Schema

**Database Schema (PostgreSQL DDL):**

```sql
-- Organizations table
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Locations table
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('operations_manager', 'procurement_team', 'location_manager')),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User-Location junction table
CREATE TABLE user_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, location_id)
);

-- Ingredients table
CREATE TABLE ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    preferred_unit VARCHAR(50) NOT NULL,
    current_price DECIMAL(10,4) DEFAULT 0,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ingredient equivalents table
CREATE TABLE ingredient_equivalents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    from_unit VARCHAR(50) NOT NULL,
    to_unit VARCHAR(50) NOT NULL,
    conversion_factor DECIMAL(10,4) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ingredient form factors table
CREATE TABLE ingredient_form_factors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    size DECIMAL(10,4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Suppliers table
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Supplier accounts table
CREATE TABLE supplier_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    account_number VARCHAR(100),
    credit_terms VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(supplier_id, location_id)
);

-- Supplier ingredients pricing table
CREATE TABLE supplier_ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    form_factor_id UUID NOT NULL REFERENCES ingredient_form_factors(id) ON DELETE CASCADE,
    price DECIMAL(10,4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,4) NOT NULL,
    is_available BOOLEAN DEFAULT true,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(supplier_id, ingredient_id, form_factor_id)
);

-- Recipes table
CREATE TABLE recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    costing DECIMAL(10,4) DEFAULT 0,
    sale_price DECIMAL(10,4) DEFAULT 0,
    yield INTEGER NOT NULL DEFAULT 1,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recipe ingredients junction table
CREATE TABLE recipe_ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    quantity DECIMAL(10,4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    cost DECIMAL(10,4) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recipe instructions table
CREATE TABLE recipe_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    instruction TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_locations_organization ON locations(organization_id);
CREATE INDEX idx_ingredients_organization ON ingredients(organization_id);
CREATE INDEX idx_suppliers_organization ON suppliers(organization_id);
CREATE INDEX idx_recipes_organization ON recipes(organization_id);
CREATE INDEX idx_recipes_location ON recipes(location_id);
CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX idx_recipe_ingredients_ingredient ON recipe_ingredients(ingredient_id);
CREATE INDEX idx_supplier_ingredients_supplier ON supplier_ingredients(supplier_id);
CREATE INDEX idx_supplier_ingredients_ingredient ON supplier_ingredients(ingredient_id);

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON locations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ingredients_updated_at BEFORE UPDATE ON ingredients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_supplier_accounts_updated_at BEFORE UPDATE ON supplier_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_recipes_updated_at BEFORE UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Frontend Architecture

### Component Architecture

**Component Organization:**
```
apps/
├── mobile/                    # React Native mobile app
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── common/        # Shared components
│   │   │   ├── forms/         # Form components
│   │   │   └── navigation/    # Navigation components
│   │   ├── screens/          # Screen components
│   │   │   ├── auth/          # Authentication screens
│   │   │   ├── recipes/       # Recipe management
│   │   │   ├── ingredients/   # Ingredient catalog
│   │   │   └── suppliers/     # Supplier directory
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API client services
│   │   ├── stores/          # Redux state management
│   │   └── utils/            # Mobile utilities
│   └── package.json
└── web/                      # React.js web app
    ├── src/
    │   ├── components/       # Reusable UI components
    │   │   ├── common/        # Shared components
    │   │   ├── forms/         # Form components
    │   │   └── layout/        # Layout components
    │   ├── pages/            # Page components
    │   │   ├── auth/          # Authentication pages
    │   │   ├── dashboard/     # Admin dashboard
    │   │   ├── recipes/       # Recipe management
    │   │   └── settings/      # System settings
    │   ├── hooks/            # Custom React hooks
    │   ├── services/         # API client services
    │   ├── stores/           # Redux state management
    │   └── utils/            # Web utilities
    └── package.json
```

### State Management Architecture

**State Structure:**
```typescript
// Redux store structure
interface RootState {
  auth: AuthState;
  user: UserState;
  organization: OrganizationState;
  recipes: RecipeState;
  ingredients: IngredientState;
  suppliers: SupplierState;
  ui: UIState;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
}

interface RecipeState {
  recipes: Recipe[];
  currentRecipe: Recipe | null;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  filters: RecipeFilters;
}

interface OrganizationState {
  organization: Organization | null;
  locations: Location[];
  currentLocation: Location | null;
  isLoading: boolean;
  error: string | null;
}
```

### Routing Architecture

**Route Organization:**
```
Mobile (React Navigation):
├── AuthStack
│   ├── LoginScreen
│   ├── RegisterScreen
│   └── ForgotPasswordScreen
├── MainTabNavigator
│   ├── RecipesTab
│   │   ├── RecipeListScreen
│   │   ├── RecipeDetailScreen
│   │   └── RecipeEditScreen
│   ├── IngredientsTab
│   │   ├── IngredientListScreen
│   │   └── IngredientDetailScreen
│   ├── SuppliersTab
│   │   ├── SupplierListScreen
│   │   └── SupplierDetailScreen
│   └── SettingsTab
│       ├── ProfileScreen
│       ├── LocationScreen
│       └── SettingsScreen

Web (React Router):
├── /auth
│   ├── /login
│   └── /register
├── /dashboard
│   ├── /recipes
│   ├── /ingredients
│   ├── /suppliers
│   └── /settings
└── /admin
    ├── /users
    ├── /organizations
    └── /system
```

## Backend Architecture

### Service Architecture

**Controller/Route Organization:**
```
apps/api/src/
├── routes/                   # API route definitions
│   ├── auth.ts               # Authentication routes
│   ├── users.ts              # User management routes
│   ├── organizations.ts      # Organization routes
│   ├── locations.ts          # Location routes
│   ├── recipes.ts            # Recipe routes
│   ├── ingredients.ts        # Ingredient routes
│   └── suppliers.ts          # Supplier routes
├── controllers/              # Business logic controllers
│   ├── AuthController.ts
│   ├── UserController.ts
│   ├── RecipeController.ts
│   ├── IngredientController.ts
│   └── SupplierController.ts
├── services/                  # Business logic services
│   ├── AuthService.ts
│   ├── UserService.ts
│   ├── RecipeService.ts
│   ├── IngredientService.ts
│   └── SupplierService.ts
├── models/                    # Data models and validation
│   ├── User.ts
│   ├── Recipe.ts
│   ├── Ingredient.ts
│   └── Supplier.ts
├── middleware/                # Express middleware
│   ├── auth.ts               # JWT authentication
│   ├── validation.ts         # Request validation
│   ├── errorHandler.ts       # Error handling
│   └── rateLimiter.ts        # Rate limiting
├── utils/                     # Utility functions
│   ├── database.ts           # Database connection
│   ├── redis.ts              # Redis connection
│   └── logger.ts             # Logging utilities
└── app.ts                    # Express app configuration
```

### Database Architecture

**Data Access Layer:**
```typescript
// Repository pattern implementation
export class RecipeRepository {
  static async findById(id: string): Promise<Recipe | null> {
    const query = `
      SELECT r.*, 
             ri.ingredient_id, ri.quantity, ri.unit, ri.cost, ri.notes,
             i.name as ingredient_name, i.preferred_unit
      FROM recipes r
      LEFT JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      LEFT JOIN ingredients i ON ri.ingredient_id = i.id
      WHERE r.id = $1 AND r.is_active = true
    `;
    
    const result = await db.query(query, [id]);
    return this.mapRecipeFromDb(result.rows);
  }

  static async findByOrganization(organizationId: string, filters: RecipeFilters): Promise<Recipe[]> {
    let query = `
      SELECT r.*, 
             ri.ingredient_id, ri.quantity, ri.unit, ri.cost, ri.notes,
             i.name as ingredient_name, i.preferred_unit
      FROM recipes r
      LEFT JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      LEFT JOIN ingredients i ON ri.ingredient_id = i.id
      WHERE r.organization_id = $1 AND r.is_active = true
    `;
    
    const params = [organizationId];
    let paramIndex = 2;
    
    if (filters.locationId) {
      query += ` AND r.location_id = $${paramIndex}`;
      params.push(filters.locationId);
      paramIndex++;
    }
    
    if (filters.search) {
      query += ` AND r.name ILIKE $${paramIndex}`;
      params.push(`%${filters.search}%`);
      paramIndex++;
    }
    
    query += ` ORDER BY r.created_at DESC`;
    
    const result = await db.query(query, params);
    return this.mapRecipesFromDb(result.rows);
  }
}
```

### Authentication and Authorization

**Auth Flow:**
```mermaid
sequenceDiagram
    participant C as Client
    participant API as API Gateway
    participant AUTH as Auth Service
    participant DB as Database
    participant CACHE as Redis

    C->>API: POST /auth/login
    API->>AUTH: Validate credentials
    AUTH->>DB: Query user
    DB-->>AUTH: User data
    AUTH->>AUTH: Verify password
    AUTH->>AUTH: Generate JWT + refresh
    AUTH->>CACHE: Store refresh token
    AUTH-->>API: Auth response
    API-->>C: JWT + refresh token
```

## Unified Project Structure

**Unified Project Structure:**
```
zintli/
├── .github/                    # CI/CD workflows
│   └── workflows/
│       ├── ci.yaml
│       └── deploy.yaml
├── apps/                       # Application packages
│   ├── mobile/                 # React Native mobile app
│   │   ├── src/
│   │   │   ├── components/     # UI components
│   │   │   │   ├── common/      # Shared components
│   │   │   │   ├── forms/       # Form components
│   │   │   │   └── navigation/ # Navigation components
│   │   │   ├── screens/         # Screen components
│   │   │   │   ├── auth/        # Authentication screens
│   │   │   │   ├── recipes/     # Recipe management
│   │   │   │   ├── ingredients/ # Ingredient catalog
│   │   │   │   └── suppliers/   # Supplier directory
│   │   │   ├── hooks/           # Custom React hooks
│   │   │   ├── services/        # API client services
│   │   │   ├── stores/          # Redux state management
│   │   │   └── utils/           # Mobile utilities
│   │   ├── public/              # Static assets
│   │   ├── tests/               # Mobile tests
│   │   ├── metro.config.js      # Metro bundler config
│   │   └── package.json
│   ├── web/                     # React.js web app
│   │   ├── src/
│   │   │   ├── components/      # UI components
│   │   │   │   ├── common/      # Shared components
│   │   │   │   ├── forms/       # Form components
│   │   │   │   └── layout/      # Layout components
│   │   │   ├── pages/           # Page components
│   │   │   │   ├── auth/        # Authentication pages
│   │   │   │   ├── dashboard/   # Admin dashboard
│   │   │   │   ├── recipes/     # Recipe management
│   │   │   │   └── settings/    # System settings
│   │   │   ├── hooks/           # Custom React hooks
│   │   │   ├── services/        # API client services
│   │   │   ├── stores/          # Redux state management
│   │   │   └── utils/           # Web utilities
│   │   ├── public/              # Static assets
│   │   ├── tests/                # Web tests
│   │   ├── next.config.js       # Next.js config
│   │   └── package.json
│   └── api/                     # Backend API
│       ├── src/
│       │   ├── routes/          # API routes
│       │   │   ├── auth.ts      # Authentication routes
│       │   │   ├── users.ts     # User management
│       │   │   ├── recipes.ts   # Recipe routes
│       │   │   ├── ingredients.ts # Ingredient routes
│       │   │   └── suppliers.ts # Supplier routes
│       │   ├── controllers/     # Business logic
│       │   │   ├── AuthController.ts
│       │   │   ├── UserController.ts
│       │   │   ├── RecipeController.ts
│       │   │   └── SupplierController.ts
│       │   ├── services/        # Business services
│       │   │   ├── AuthService.ts
│       │   │   ├── UserService.ts
│       │   │   ├── RecipeService.ts
│       │   │   └── SupplierService.ts
│       │   ├── models/         # Data models
│       │   │   ├── User.ts
│       │   │   ├── Recipe.ts
│       │   │   ├── Ingredient.ts
│       │   │   └── Supplier.ts
│       │   ├── middleware/       # Express middleware
│       │   │   ├── auth.ts      # JWT authentication
│       │   │   ├── validation.ts # Request validation
│       │   │   ├── errorHandler.ts # Error handling
│       │   │   └── rateLimiter.ts # Rate limiting
│       │   ├── utils/            # Backend utilities
│       │   │   ├── database.ts   # Database connection
│       │   │   ├── redis.ts      # Redis connection
│       │   │   └── logger.ts     # Logging utilities
│       │   └── app.ts            # Express app
│       ├── tests/                # Backend tests
│       └── package.json
├── packages/                    # Shared packages
│   ├── shared/                  # Shared types/utilities
│   │   ├── src/
│   │   │   ├── types/           # TypeScript interfaces
│   │   │   │   ├── User.ts
│   │   │   │   ├── Recipe.ts
│   │   │   │   ├── Ingredient.ts
│   │   │   │   └── Supplier.ts
│   │   │   ├── constants/       # Shared constants
│   │   │   │   ├── api.ts       # API endpoints
│   │   │   │   ├── roles.ts     # User roles
│   │   │   │   └── validation.ts # Validation rules
│   │   │   └── utils/           # Shared utilities
│   │   │       ├── validation.ts # Validation helpers
│   │   │       ├── formatting.ts # Data formatting
│   │   │       └── calculations.ts # Business calculations
│   │   └── package.json
│   ├── ui/                      # Shared UI components
│   │   ├── src/
│   │   │   ├── components/      # Reusable components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   └── Modal.tsx
│   │   │   ├── hooks/           # Shared hooks
│   │   │   │   ├── useAuth.ts
│   │   │   │   ├── useApi.ts
│   │   │   │   └── useLocalStorage.ts
│   │   │   └── styles/          # Shared styles
│   │   │       ├── theme.ts
│   │   │       └── colors.ts
│   │   └── package.json
│   └── config/                  # Shared configuration
│       ├── eslint/
│       │   ├── base.js
│       │   ├── react.js
│       │   └── node.js
│       ├── typescript/
│       │   ├── base.json
│       │   ├── react.json
│       │   └── node.json
│       └── jest/
│           ├── base.js
│           ├── react.js
│           └── node.js
├── infrastructure/              # Infrastructure as Code
│   ├── docker/
│   │   ├── Dockerfile.mobile
│   │   ├── Dockerfile.web
│   │   ├── Dockerfile.api
│   │   └── docker-compose.yml
│   ├── scripts/
│   │   ├── build.sh
│   │   ├── deploy.sh
│   │   └── test.sh
│   └── k8s/                     # Kubernetes manifests (future)
│       ├── namespace.yaml
│       ├── deployment.yaml
│       └── service.yaml
├── docs/                        # Documentation
│   ├── prd.md
│   ├── architecture.md
│   └── api/                     # API documentation
│       └── openapi.yaml
├── .env.example                 # Environment template
├── package.json                 # Root package.json
├── turbo.json                   # Turborepo configuration
├── tsconfig.json                # Root TypeScript config
├── .gitignore
└── README.md
```

## Development Workflow

### Local Development Setup

**Prerequisites:**
```bash
# Required software versions
Node.js >= 18.0.0
npm >= 9.0.0
Docker >= 20.0.0
Docker Compose >= 2.0.0

# Mobile development (for React Native)
# iOS: Xcode >= 14.0, iOS Simulator
# Android: Android Studio, Android SDK
```

**Initial Setup:**
```bash
# Clone repository
git clone https://github.com/your-org/zintli.git
cd zintli

# Install dependencies
npm install

# Copy environment files
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
cp apps/web/.env.example apps/web/.env

# Build and start all services with Docker
docker-compose up -d

# Run database migrations inside container
docker-compose exec api npm run db:migrate

# Seed development data inside container
docker-compose exec api npm run db:seed
```

**Development Commands:**
```bash
# Start all services (Docker containers)
docker-compose up -d

# Start all services with logs
docker-compose up

# Start specific services
docker-compose up api web
docker-compose up api redis postgres

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# View logs
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f postgres

# Execute commands in containers
docker-compose exec api npm run test
docker-compose exec api npm run db:migrate
docker-compose exec web npm run build

# Rebuild containers after code changes
docker-compose up --build

# Run tests in containers
docker-compose exec api npm run test
docker-compose exec web npm run test

# Mobile development (outside Docker)
npm run mobile:dev
```

### Environment Configuration

**Docker Environment Variables:**

**Backend (.env):**
```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration (Docker service names)
DATABASE_URL=postgresql://zintli:password@postgres:5432/zintli_dev
REDIS_URL=redis://redis:6379

# JWT Configuration
JWT_SECRET=dev-jwt-secret
JWT_EXPIRES_IN=6m
REFRESH_TOKEN_EXPIRES_IN=30d

# External APIs
USDA_API_KEY=your-usda-api-key
SENDGRID_API_KEY=your-sendgrid-api-key

# CORS Configuration (Docker service ports)
CORS_ORIGIN=http://localhost:3001,http://localhost:3002
```

**Frontend (.env.local):**
```bash
# API Configuration (Docker service)
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_WS_URL=ws://localhost:3000

# Feature Flags
REACT_APP_ENABLE_OFFLINE=true
REACT_APP_ENABLE_ANALYTICS=false

# Development
REACT_APP_ENV=development
```

**Mobile (.env):**
```bash
# API Configuration
API_URL=http://localhost:3000/api/v1

# Feature Flags
ENABLE_OFFLINE_SYNC=true
ENABLE_ANALYTICS=false

# Development
ENV=development
```

## Deployment Architecture

### Deployment Strategy

**Frontend Deployment:**
- **Platform:** VPS with Docker containers
- **Build Command:** `npm run build`
- **Output Directory:** `dist/`
- **CDN/Edge:** Nginx reverse proxy with static file serving

**Backend Deployment:**
- **Platform:** VPS with Docker containers
- **Build Command:** `npm run build`
- **Deployment Method:** Docker container with PM2 process management

### CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy to VPS

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm run test
      
      - name: Run linting
        run: npm run lint
      
      - name: Run type checking
        run: npm run type-check

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker images
        run: |
          docker build -f infrastructure/docker/Dockerfile.api -t zintli-api:latest .
          docker build -f infrastructure/docker/Dockerfile.web -t zintli-web:latest .
      
      - name: Save Docker images
        run: |
          docker save zintli-api:latest | gzip > api-image.tar.gz
          docker save zintli-web:latest | gzip > web-image.tar.gz
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v3
        with:
          name: docker-images
          path: |
            api-image.tar.gz
            web-image.tar.gz

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to VPS
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USERNAME }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            # Pull latest code
            cd /var/www/zintli
            git pull origin main
            
            # Stop existing containers
            docker-compose down
            
            # Load new images
            docker load < api-image.tar.gz
            docker load < web-image.tar.gz
            
            # Start services
            docker-compose up -d
            
            # Run database migrations
            docker-compose exec api npm run db:migrate
            
            # Health check
            curl -f http://localhost:3000/health || exit 1
```

### Environments

| Environment | Frontend URL | Backend URL | Purpose |
|-------------|--------------|-------------|---------|
| Development | http://localhost:3001 | http://localhost:3000 | Local development |
| Staging | https://staging.zintli.app | https://staging-api.zintli.app | Pre-production testing |
| Production | https://app.zintli.app | https://api.zintli.app | Live environment |

## Security and Performance

### Security Requirements

**Frontend Security:**
- CSP Headers: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'`
- XSS Prevention: React's built-in XSS protection, input sanitization, Content Security Policy
- Secure Storage: Encrypted local storage for mobile, secure HTTP-only cookies for web

**Backend Security:**
- Input Validation: Joi schema validation for all API endpoints, SQL injection prevention
- Rate Limiting: 100 requests per minute per IP, 1000 requests per hour per user
- CORS Policy: `Access-Control-Allow-Origin: https://app.zintli.app, https://staging.zintli.app`

**Authentication Security:**
- Token Storage: Secure HTTP-only cookies for web, encrypted AsyncStorage for mobile
- Session Management: 6-month JWT expiration with 30-day refresh token rotation
- Password Policy: Minimum 8 characters, uppercase, lowercase, number, special character

### Performance Optimization

**Frontend Performance:**
- Bundle Size Target: <2MB initial bundle, <500KB per route
- Loading Strategy: Code splitting, lazy loading, image optimization
- Caching Strategy: Service worker for offline support, React Query for API caching

**Backend Performance:**
- Response Time Target: <200ms for API endpoints, <100ms for database queries
- Database Optimization: Indexed queries, connection pooling, query optimization
- Caching Strategy: Redis for session storage, API response caching, database query caching

## Testing Strategy

### Testing Pyramid

```
E2E Tests
/        \
Integration Tests
/            \
Frontend Unit  Backend Unit
```

### Test Organization

**Frontend Tests:**
```
apps/mobile/tests/
├── __mocks__/           # Mock files
├── components/          # Component tests
│   ├── RecipeCard.test.tsx
│   ├── IngredientList.test.tsx
│   └── SupplierCard.test.tsx
├── screens/             # Screen tests
│   ├── AuthScreen.test.tsx
│   ├── RecipeListScreen.test.tsx
│   └── RecipeDetailScreen.test.tsx
├── hooks/               # Hook tests
│   ├── useAuth.test.ts
│   ├── useRecipes.test.ts
│   └── useApi.test.ts
├── services/            # Service tests
│   ├── ApiClient.test.ts
│   └── RecipeService.test.ts
└── e2e/                 # E2E tests
    ├── auth.e2e.ts
    ├── recipe-management.e2e.ts
    └── ingredient-catalog.e2e.ts
```

**Backend Tests:**
```
apps/api/tests/
├── unit/                # Unit tests
│   ├── services/
│   │   ├── AuthService.test.ts
│   │   ├── RecipeService.test.ts
│   │   └── IngredientService.test.ts
│   ├── controllers/
│   │   ├── AuthController.test.ts
│   │   ├── RecipeController.test.ts
│   │   └── UserController.test.ts
│   └── utils/
│       ├── validation.test.ts
│       └── calculations.test.ts
├── integration/         # Integration tests
│   ├── auth.test.ts
│   ├── recipes.test.ts
│   ├── ingredients.test.ts
│   └── suppliers.test.ts
└── e2e/                 # E2E tests
    ├── api-endpoints.test.ts
    └── database.test.ts
```

## Coding Standards

### Critical Fullstack Rules

- **Type Sharing:** Always define types in packages/shared and import from there
- **API Calls:** Never make direct HTTP calls - use the service layer
- **Environment Variables:** Access only through config objects, never process.env directly
- **Error Handling:** All API routes must use the standard error handler
- **State Updates:** Never mutate state directly - use proper state management patterns

### Naming Conventions

| Element | Frontend | Backend | Example |
|---------|----------|---------|---------|
| Components | PascalCase | - | `UserProfile.tsx` |
| Hooks | camelCase with 'use' | - | `useAuth.ts` |
| API Routes | - | kebab-case | `/api/user-profile` |
| Database Tables | - | snake_case | `user_profiles` |

## Error Handling Strategy

### Error Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as API Gateway
    participant S as Service
    participant DB as Database

    C->>API: Request
    API->>S: Process request
    S->>DB: Query database
    DB-->>S: Error response
    S-->>API: Service error
    API->>API: Format error response
    API-->>C: Standardized error
```

### Error Response Format

```typescript
interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}
```

## Monitoring and Observability

### Monitoring Stack

- **Frontend Monitoring:** React Native Crashlytics, Web Vitals
- **Backend Monitoring:** Winston logging, Morgan request logging
- **Error Tracking:** Sentry integration
- **Performance Monitoring:** Custom metrics for API response times

### Key Metrics

**Frontend Metrics:**
- Core Web Vitals
- JavaScript errors
- API response times
- User interactions

**Backend Metrics:**
- Request rate
- Error rate
- Response time
- Database query performance

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-27  
**Next Review:** 2025-02-27
