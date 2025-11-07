# Data Model: Authentication and User Management

**Feature**: Authentication and User Management  
**Date**: 2025-01-27  
**Phase**: 1 - Design & Contracts

## Entity Definitions

### User Entity

**Purpose**: Represents a food service professional with unique identity, role, location assignments, and profile information.

```typescript
interface User {
  id: string;                    // UUID primary key
  email: string;                 // Unique email address
  passwordHash: string;          // bcrypt hashed password
  firstName: string;             // User's first name
  lastName: string;              // User's last name
  phone?: string;                // Optional phone number
  isActive: boolean;             // Account status
  emailVerified: boolean;        // Email verification status
  lastLoginAt?: Date;            // Last successful login
  createdAt: Date;               // Account creation timestamp
  updatedAt: Date;               // Last profile update timestamp
  organizationId: string;        // Foreign key to Organization
  roleId: string;                // Foreign key to Role
  profileData: UserProfile;      // JSON field for additional profile info
}
```

**Validation Rules**:
- Email must be valid format and unique across system
- Password must be at least 8 characters with complexity requirements
- First name and last name are required
- Phone number must be valid format if provided
- Organization and role assignments are required

**State Transitions**:
- `pending` → `active` (email verification)
- `active` → `suspended` (admin action)
- `suspended` → `active` (admin action)
- `active` → `inactive` (user deactivation)

### Organization Entity

**Purpose**: Represents a food service company with multiple locations and hierarchical structure.

```typescript
interface Organization {
  id: string;                    // UUID primary key
  name: string;                  // Organization name
  domain?: string;               // Optional domain for email validation
  isActive: boolean;             // Organization status
  settings: OrganizationSettings; // JSON field for org-specific settings
  createdAt: Date;               // Organization creation timestamp
  updatedAt: Date;               // Last update timestamp
  createdBy: string;             // Foreign key to User (creator)
}
```

**Validation Rules**:
- Name is required and must be unique
- Domain must be valid format if provided
- Settings must be valid JSON structure

### Location Entity

**Purpose**: Represents a physical site within an organization with specific users and data access.

```typescript
interface Location {
  id: string;                    // UUID primary key
  name: string;                  // Location name
  address: Address;              // Physical address
  isActive: boolean;             // Location status
  settings: LocationSettings;    // JSON field for location-specific settings
  organizationId: string;        // Foreign key to Organization
  createdAt: Date;               // Location creation timestamp
  updatedAt: Date;               // Last update timestamp
  createdBy: string;             // Foreign key to User (creator)
}

interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}
```

**Validation Rules**:
- Name is required and must be unique within organization
- Address fields are required
- Organization assignment is required

### Role Entity

**Purpose**: Represents user permission level with defined access rights.

```typescript
interface Role {
  id: string;                    // UUID primary key
  name: string;                  // Role name (operations_manager, procurement_team, location_manager)
  description: string;           // Role description
  permissions: Permission[];     // Array of permission objects
  isSystemRole: boolean;         // System-defined vs custom role
  organizationId?: string;       // Foreign key to Organization (for custom roles)
  createdAt: Date;               // Role creation timestamp
  updatedAt: Date;               // Last update timestamp
}

interface Permission {
  resource: string;              // Resource being accessed (users, locations, orders, etc.)
  actions: string[];             // Allowed actions (read, write, delete, manage)
  scope: 'organization' | 'location' | 'self'; // Scope of access
}
```

**Validation Rules**:
- Name is required and must be unique within organization
- Permissions must be valid resource-action combinations
- System roles cannot be modified by users

### Session Entity

**Purpose**: Represents active user authentication state with timeout and security controls.

```typescript
interface Session {
  id: string;                    // UUID primary key
  userId: string;                // Foreign key to User
  refreshToken: string;          // JWT refresh token
  accessToken: string;           // JWT access token
  expiresAt: Date;               // Session expiration
  deviceInfo: DeviceInfo;        // Device and browser information
  ipAddress: string;             // Client IP address
  isActive: boolean;             // Session status
  createdAt: Date;               // Session creation timestamp
  lastUsedAt: Date;              // Last activity timestamp
}

interface DeviceInfo {
  userAgent: string;
  platform: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  appVersion?: string;           // For mobile apps
}
```

**Validation Rules**:
- User assignment is required
- Tokens must be valid JWT format
- Expiration must be in the future
- Device info is required for security

### UserLocationAssignment Entity

**Purpose**: Junction table for many-to-many relationship between users and locations.

```typescript
interface UserLocationAssignment {
  id: string;                    // UUID primary key
  userId: string;                // Foreign key to User
  locationId: string;            // Foreign key to Location
  isActive: boolean;             // Assignment status
  assignedAt: Date;              // Assignment timestamp
  assignedBy: string;            // Foreign key to User (who assigned)
}
```

**Validation Rules**:
- User and location must exist
- Assignment must be unique per user-location pair
- Assigned by user must have appropriate permissions

## Relationships

### One-to-Many Relationships
- Organization → Users (one organization has many users)
- Organization → Locations (one organization has many locations)
- Organization → Roles (one organization has many custom roles)
- User → Sessions (one user has many sessions)
- Location → UserLocationAssignments (one location has many user assignments)

### Many-to-Many Relationships
- Users ↔ Locations (through UserLocationAssignment)
- Users ↔ Roles (direct assignment, but roles can be shared)

### Self-Referencing Relationships
- User → User (createdBy relationships for audit trail)

## Database Schema

### Primary Tables
```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  email_verified BOOLEAN DEFAULT false,
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  role_id UUID NOT NULL REFERENCES roles(id),
  profile_data JSONB
);

-- Organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) UNIQUE NOT NULL,
  domain VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  settings JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id)
);

-- Locations table
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  settings JSONB,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id),
  UNIQUE(name, organization_id)
);

-- Roles table
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL,
  is_system_role BOOLEAN DEFAULT false,
  organization_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(name, organization_id)
);

-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  refresh_token VARCHAR(500) NOT NULL,
  access_token VARCHAR(500) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  device_info JSONB NOT NULL,
  ip_address INET NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  last_used_at TIMESTAMP DEFAULT NOW()
);

-- User location assignments table
CREATE TABLE user_location_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  assigned_at TIMESTAMP DEFAULT NOW(),
  assigned_by UUID NOT NULL REFERENCES users(id),
  UNIQUE(user_id, location_id)
);
```

### Indexes
```sql
-- Performance indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token ON sessions(refresh_token);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_user_location_user ON user_location_assignments(user_id);
CREATE INDEX idx_user_location_location ON user_location_assignments(location_id);
CREATE INDEX idx_locations_organization ON locations(organization_id);
CREATE INDEX idx_roles_organization ON roles(organization_id);
```

### Constraints
```sql
-- Email validation constraint
ALTER TABLE users ADD CONSTRAINT check_email_format 
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Phone validation constraint
ALTER TABLE users ADD CONSTRAINT check_phone_format 
  CHECK (phone IS NULL OR phone ~* '^\+?[1-9]\d{1,14}$');

-- Password complexity constraint
ALTER TABLE users ADD CONSTRAINT check_password_length 
  CHECK (char_length(password_hash) >= 60); -- bcrypt hash length

-- Session expiration constraint
ALTER TABLE sessions ADD CONSTRAINT check_session_expiration 
  CHECK (expires_at > created_at);
```

## Data Validation Rules

### User Registration
- Email must be unique and valid format
- Password must meet complexity requirements (8+ chars, mixed case, numbers, symbols)
- First name and last name are required
- Organization and role must be valid

### User Authentication
- Email must exist and be verified
- Password must match stored hash
- User account must be active
- Session must not be expired

### Role-Based Access Control
- User must have valid role assignment
- Role must have required permissions for resource
- User must have location access for location-specific resources
- Session must be active and not expired

### Multi-Location Access
- User must be assigned to location
- Assignment must be active
- User must have appropriate role for location
- Location must be active and belong to user's organization
