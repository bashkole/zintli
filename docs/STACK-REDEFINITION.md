# Stack Redefinition: Layered Architecture

**Date**: 2025-01-27  
**Status**: Implementation Plan  
**Purpose**: Redefine the backend stack to properly separate concerns and fix navigation/data access issues

---

## Problem Statement

The current codebase has a **critical architectural issue**: database interactions and routing logic are mixed together, causing:

1. **Navigation Issues**: Routes directly contain business logic
2. **Data Access Issues**: Controllers directly use Prisma, making it impossible to:
   - Test business logic independently
   - Swap database implementations
   - Reuse data access patterns
   - Maintain consistent error handling
3. **Code Duplication**: Similar Prisma queries scattered across controllers
4. **Tight Coupling**: Changes to database schema require changes in multiple controller files

---

## Current Architecture (Problematic)

```
┌─────────────┐
│   Routes    │  ← Define HTTP endpoints
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Controllers │  ← Handle HTTP request/response
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Prisma    │  ← Direct database access (PROBLEM!)
└─────────────┘
```

**Issues:**
- Controllers contain business logic AND database queries
- No separation of concerns
- Difficult to test
- No data access abstraction

---

## New Architecture (Solution)

```
┌─────────────┐
│   Routes    │  ← HTTP endpoint definitions only
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Controllers │  ← HTTP request/response handling ONLY
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Services   │  ← Business logic and orchestration
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Repositories │  ← Data access layer (abstraction)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Prisma    │  ← Database ORM
└─────────────┘
```

### Layer Responsibilities

#### 1. Routes (`api/src/api/routes/`)
- **Purpose**: Define HTTP endpoints and middleware
- **Responsibilities**:
  - Route definitions
  - Middleware application (auth, validation)
  - Request delegation to controllers
- **DO NOT**:
  - Access database
  - Contain business logic
  - Handle HTTP responses directly

#### 2. Controllers (`api/src/api/controllers/`)
- **Purpose**: Handle HTTP request/response
- **Responsibilities**:
  - Extract request data (params, query, body)
  - Call appropriate service methods
  - Format HTTP responses
  - Handle HTTP-specific errors
- **DO NOT**:
  - Access database directly
  - Contain business logic
  - Use Prisma directly

#### 3. Services (`api/src/services/`)
- **Purpose**: Business logic and orchestration
- **Responsibilities**:
  - Implement business rules
  - Orchestrate multiple repository calls
  - Validate business constraints
  - Transform data between layers
  - Handle business-level errors
- **DO NOT**:
  - Access database directly (use repositories)
  - Handle HTTP concerns

#### 4. Repositories (`api/src/repositories/`)
- **Purpose**: Data access abstraction
- **Responsibilities**:
  - All database operations
  - Query building
  - Data mapping (Prisma → Domain)
  - Transaction management
  - Database-specific error handling
- **DO NOT**:
  - Contain business logic
  - Handle HTTP concerns

#### 5. Prisma (`api/prisma/`)
- **Purpose**: Database ORM
- **Responsibilities**:
  - Schema definition
  - Query execution
  - Type generation
- **Access**: Only through repositories

---

## Implementation Structure

```
api/src/
├── api/
│   ├── routes/           # HTTP route definitions
│   │   ├── users.ts
│   │   ├── organizations.ts
│   │   └── ...
│   ├── controllers/      # HTTP request/response handlers
│   │   ├── userController.ts
│   │   ├── organizationController.ts
│   │   └── ...
│   └── middleware/       # Express middleware
│       ├── auth.ts
│       ├── validation.ts
│       └── ...
├── services/            # Business logic layer
│   ├── userService.ts
│   ├── organizationService.ts
│   └── ...
├── repositories/        # Data access layer (NEW)
│   ├── base/
│   │   ├── IRepository.ts      # Repository interface
│   │   └── BaseRepository.ts   # Base implementation
│   ├── userRepository.ts
│   ├── organizationRepository.ts
│   ├── locationRepository.ts
│   ├── recipeRepository.ts
│   └── ...
└── config/
    └── database.ts      # Prisma client export
```

---

## Repository Pattern Implementation

### Base Repository Interface

```typescript
// api/src/repositories/base/IRepository.ts
export interface IRepository<T, TCreate, TUpdate, TWhere> {
  findById(id: string): Promise<T | null>;
  findMany(where?: TWhere, options?: FindManyOptions): Promise<T[]>;
  create(data: TCreate): Promise<T>;
  update(id: string, data: TUpdate): Promise<T>;
  delete(id: string): Promise<void>;
  count(where?: TWhere): Promise<number>;
  exists(where: TWhere): Promise<boolean>;
}
```

### Base Repository Implementation

```typescript
// api/src/repositories/base/BaseRepository.ts
export abstract class BaseRepository<T, TCreate, TUpdate, TWhere> 
  implements IRepository<T, TCreate, TUpdate, TWhere> {
  
  protected prisma: PrismaClient;
  
  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  
  abstract findById(id: string): Promise<T | null>;
  abstract findMany(where?: TWhere, options?: FindManyOptions): Promise<T[]>;
  abstract create(data: TCreate): Promise<T>;
  abstract update(id: string, data: TUpdate): Promise<T>;
  abstract delete(id: string): Promise<void>;
  abstract count(where?: TWhere): Promise<number>;
  abstract exists(where: TWhere): Promise<boolean>;
}
```

### Example: User Repository

```typescript
// api/src/repositories/userRepository.ts
export class UserRepository extends BaseRepository<User, CreateUserInput, UpdateUserInput, UserWhereInput> {
  
  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: { role: true, organization: true }
    });
  }
  
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
      include: { role: true, organization: true }
    });
  }
  
  async findManyByOrganization(organizationId: string, options?: FindManyOptions): Promise<User[]> {
    return this.prisma.user.findMany({
      where: { organizationId },
      include: { role: true, locationAssignments: true },
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy
    });
  }
  
  // ... other methods
}
```

---

## Service Layer Implementation

### Example: User Service

```typescript
// api/src/services/userService.ts
export class UserService {
  constructor(
    private userRepository: UserRepository,
    private organizationRepository: OrganizationRepository,
    private roleRepository: RoleRepository,
    private securityService: SecurityService,
    private auditService: AuditService
  ) {}
  
  async listUsers(filters: ListUsersFilters, authUser: AuthenticatedUser): Promise<ListUsersResult> {
    // Business logic: Determine which users the authenticated user can see
    const targetOrganizationId = this.determineTargetOrganization(filters, authUser);
    
    // Business logic: Build search criteria
    const where = this.buildUserSearchCriteria(filters, targetOrganizationId);
    
    // Data access: Use repository
    const [users, total] = await Promise.all([
      this.userRepository.findMany(where, {
        skip: filters.skip,
        take: filters.limit,
        orderBy: { createdAt: 'desc' }
      }),
      this.userRepository.count(where)
    ]);
    
    return {
      users,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        pages: Math.ceil(total / filters.limit)
      }
    };
  }
  
  async createUser(input: CreateUserInput, authUser: AuthenticatedUser): Promise<User> {
    // Business logic: Validate permissions
    this.validateCreateUserPermissions(authUser, input.organizationId);
    
    // Business logic: Check email uniqueness
    const existingUser = await this.userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new CustomError('Email already exists', 409);
    }
    
    // Business logic: Resolve role
    const role = await this.resolveRole(input.roleId, input.roleName, input.organizationId);
    
    // Business logic: Hash password
    const passwordHash = await this.securityService.hashPassword(input.password);
    
    // Data access: Create user via repository
    const user = await this.userRepository.create({
      ...input,
      passwordHash,
      roleId: role.id,
      organizationId: input.organizationId
    });
    
    // Business logic: Audit logging
    await this.auditService.log({
      userId: authUser.userId,
      action: 'USER_CREATED',
      resource: 'USER',
      resourceId: user.id
    });
    
    return user;
  }
  
  // ... other methods
}
```

---

## Controller Refactoring

### Before (Problematic)

```typescript
// OLD: Direct Prisma access in controller
export const userController = {
  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = req.user;
      const { search, role, page, limit } = req.query;
      
      // Direct Prisma query (WRONG!)
      const users = await prisma.user.findMany({
        where: {
          organizationId: authUser.organizationId,
          ...(search && {
            OR: [
              { email: { contains: search } },
              { firstName: { contains: search } }
            ]
          })
        },
        skip: (page - 1) * limit,
        take: limit
      });
      
      res.json({ success: true, users });
    } catch (error) {
      next(error);
    }
  }
};
```

### After (Correct)

```typescript
// NEW: Use service layer
export const userController = {
  async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const filters = {
        search: req.query.search as string,
        role: req.query.role as string,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 25
      };
      
      // Delegate to service
      const result = await userService.listUsers(filters, req.user!);
      
      // Format HTTP response
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
};
```

---

## Migration Strategy

### Phase 1: Create Repository Infrastructure
1. Create base repository interface and abstract class
2. Create repository directory structure
3. Set up dependency injection container (or simple factory)

### Phase 2: Migrate Core Entities (Priority Order)
1. **User** (most critical)
2. **Organization**
3. **Location**
4. **Role**
5. **Recipe**
6. **Supplier**
7. Other entities...

### Phase 3: Refactor Services
1. Update services to use repositories
2. Move business logic from controllers to services
3. Remove direct Prisma calls from services

### Phase 4: Refactor Controllers
1. Update controllers to use services only
2. Remove all Prisma imports from controllers
3. Simplify controller methods

### Phase 5: Testing & Validation
1. Test each layer independently
2. Integration tests for full flow
3. Performance testing

---

## Benefits

### 1. Separation of Concerns
- Each layer has a single, clear responsibility
- Changes to one layer don't affect others

### 2. Testability
- Repositories can be mocked for service tests
- Services can be mocked for controller tests
- Each layer can be tested independently

### 3. Maintainability
- Business logic centralized in services
- Database queries centralized in repositories
- Easy to locate and fix bugs

### 4. Flexibility
- Can swap database implementations (e.g., Prisma → TypeORM)
- Can add caching layer without changing services
- Can add API versioning without changing business logic

### 5. Code Reuse
- Repository methods can be reused across services
- Service methods can be reused across controllers
- Consistent error handling

---

## Rules & Guidelines

### DO:
- ✅ Controllers should only handle HTTP concerns
- ✅ Services should contain all business logic
- ✅ Repositories should handle all database access
- ✅ Use dependency injection for repositories in services
- ✅ Keep layers loosely coupled

### DON'T:
- ❌ Controllers should NOT access Prisma directly
- ❌ Controllers should NOT contain business logic
- ❌ Services should NOT access Prisma directly
- ❌ Repositories should NOT contain business logic
- ❌ Don't skip layers (e.g., Controller → Repository)

---

## Next Steps

1. **Create base repository infrastructure**
2. **Implement User repository** (highest priority)
3. **Refactor UserService to use UserRepository**
4. **Refactor UserController to use UserService**
5. **Repeat for other entities**

---

## References

- Repository Pattern: https://martinfowler.com/eaaCatalog/repository.html
- Clean Architecture: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- Layered Architecture: https://www.oreilly.com/library/view/software-architecture-patterns/9781491971437/ch01.html
