# Data Model: Foundation and Core Infrastructure

**Date**: 2025-01-27  
**Feature**: 001-foundation-core-infra  
**Purpose**: Define the core data entities and relationships for the food service platform

## Entity Overview

The data model consists of five core entities that form the foundation of the multi-location food service platform:

1. **User** - Food service professionals with authentication and role-based access
2. **Organization** - Company or business entity with multiple locations
3. **Location** - Physical site or facility within an organization
4. **Recipe** - Cooking recipes with ingredients and instructions
5. **Role** - User permission levels and access rights

## Entity Definitions

### User Entity

**Purpose**: Represents a food service professional with authentication credentials, role, and location assignments.

**Fields**:
- `id` (UUID, Primary Key) - Unique identifier
- `email` (String, Unique, Not Null) - User's email address for authentication
- `password_hash` (String, Not Null) - Bcrypt hashed password
- `first_name` (String, Not Null) - User's first name
- `last_name` (String, Not Null) - User's last name
- `role_id` (UUID, Foreign Key, Not Null) - Reference to Role entity
- `organization_id` (UUID, Foreign Key, Not Null) - Reference to Organization entity
- `is_active` (Boolean, Default: true) - Account status
- `last_login` (Timestamp, Nullable) - Last successful login
- `created_at` (Timestamp, Not Null) - Account creation time
- `updated_at` (Timestamp, Not Null) - Last update time

**Validation Rules**:
- Email must be valid format and unique across all users
- Password must be at least 8 characters with complexity requirements
- First and last name must be non-empty strings
- User must belong to exactly one organization

**State Transitions**:
- `pending` → `active` (after email verification)
- `active` → `suspended` (admin action)
- `suspended` → `active` (admin action)
- `active` → `deleted` (soft delete)

### Organization Entity

**Purpose**: Represents a company or business entity that can have multiple locations.

**Fields**:
- `id` (UUID, Primary Key) - Unique identifier
- `name` (String, Not Null) - Organization name
- `description` (Text, Nullable) - Organization description
- `address` (JSON, Not Null) - Primary address information
- `phone` (String, Nullable) - Primary contact phone
- `email` (String, Nullable) - Primary contact email
- `settings` (JSON, Default: {}) - Organization-specific settings
- `is_active` (Boolean, Default: true) - Organization status
- `created_at` (Timestamp, Not Null) - Creation time
- `updated_at` (Timestamp, Not Null) - Last update time

**Validation Rules**:
- Name must be non-empty and unique
- Address must contain required fields (street, city, country)
- Phone and email must be valid formats if provided

**State Transitions**:
- `active` → `suspended` (admin action)
- `suspended` → `active` (admin action)

### Location Entity

**Purpose**: Represents a physical site or facility within an organization.

**Fields**:
- `id` (UUID, Primary Key) - Unique identifier
- `organization_id` (UUID, Foreign Key, Not Null) - Reference to Organization
- `name` (String, Not Null) - Location name
- `description` (Text, Nullable) - Location description
- `address` (JSON, Not Null) - Location address information
- `phone` (String, Nullable) - Location contact phone
- `email` (String, Nullable) - Location contact email
- `settings` (JSON, Default: {}) - Location-specific settings
- `is_active` (Boolean, Default: true) - Location status
- `created_at` (Timestamp, Not Null) - Creation time
- `updated_at` (Timestamp, Not Null) - Last update time

**Validation Rules**:
- Name must be non-empty within organization scope
- Address must contain required fields
- Must belong to exactly one organization

**State Transitions**:
- `active` → `suspended` (admin action)
- `suspended` → `active` (admin action)

### Recipe Entity

**Purpose**: Represents a cooking recipe with ingredients, instructions, and metadata.

**Fields**:
- `id` (UUID, Primary Key) - Unique identifier
- `organization_id` (UUID, Foreign Key, Not Null) - Reference to Organization
- `location_id` (UUID, Foreign Key, Nullable) - Reference to Location (optional)
- `name` (String, Not Null) - Recipe name
- `description` (Text, Nullable) - Recipe description
- `ingredients` (JSON, Not Null) - Array of ingredient objects
- `instructions` (JSON, Not Null) - Array of instruction steps
- `servings` (Integer, Default: 1) - Number of servings
- `prep_time` (Integer, Nullable) - Preparation time in minutes
- `cook_time` (Integer, Nullable) - Cooking time in minutes
- `difficulty` (Enum: 'easy', 'medium', 'hard', Nullable) - Recipe difficulty
- `tags` (JSON, Default: []) - Array of recipe tags
- `is_shared` (Boolean, Default: false) - Whether recipe is shared across locations
- `version` (Integer, Default: 1) - Recipe version for tracking changes
- `created_by` (UUID, Foreign Key, Not Null) - Reference to User who created
- `created_at` (Timestamp, Not Null) - Creation time
- `updated_at` (Timestamp, Not Null) - Last update time

**Validation Rules**:
- Name must be non-empty
- Ingredients must be non-empty array with valid structure
- Instructions must be non-empty array with valid structure
- Servings must be positive integer
- Times must be non-negative integers if provided
- Must belong to exactly one organization

**State Transitions**:
- Version increments on each update
- `draft` → `published` (when ready for use)
- `published` → `archived` (when no longer needed)

### Role Entity

**Purpose**: Represents a user's permission level and access rights within the system.

**Fields**:
- `id` (UUID, Primary Key) - Unique identifier
- `name` (String, Not Null, Unique) - Role name
- `description` (Text, Nullable) - Role description
- `permissions` (JSON, Not Null) - Array of permission strings
- `is_system_role` (Boolean, Default: false) - Whether role is system-defined
- `created_at` (Timestamp, Not Null) - Creation time
- `updated_at` (Timestamp, Not Null) - Last update time

**Validation Rules**:
- Name must be non-empty and unique
- Permissions must be valid permission strings
- System roles cannot be deleted

**Predefined Roles**:
- `super_admin` - Full system access across all organizations
- `organization_admin` - Full access within organization
- `location_manager` - Management access to assigned locations
- `operations_manager` - Operations management within organization
- `procurement_team` - Procurement and supplier management
- `chef` - Recipe creation and management
- `staff` - Basic access to assigned location data

## Relationships

### One-to-Many Relationships

1. **Organization → Users**
   - One organization can have many users
   - Each user belongs to exactly one organization

2. **Organization → Locations**
   - One organization can have many locations
   - Each location belongs to exactly one organization

3. **Organization → Recipes**
   - One organization can have many recipes
   - Each recipe belongs to exactly one organization

4. **Location → Recipes** (Optional)
   - One location can have many location-specific recipes
   - Recipe can be organization-wide (location_id = null) or location-specific

5. **Role → Users**
   - One role can be assigned to many users
   - Each user has exactly one role

6. **User → Recipes** (Created By)
   - One user can create many recipes
   - Each recipe is created by exactly one user

### Many-to-Many Relationships

1. **Users ↔ Locations** (Assignment)
   - Users can be assigned to multiple locations
   - Locations can have multiple assigned users
   - Junction table: `user_location_assignments`

## Data Integrity Constraints

### Primary Keys
- All entities use UUID primary keys for global uniqueness
- UUIDs prevent enumeration attacks and ensure distributed system compatibility

### Foreign Key Constraints
- All foreign key relationships are enforced at database level
- Cascade rules: ON DELETE RESTRICT for critical relationships
- ON DELETE CASCADE for dependent data (e.g., user_location_assignments)

### Unique Constraints
- User email addresses must be unique globally
- Organization names must be unique globally
- Location names must be unique within organization
- Role names must be unique globally

### Check Constraints
- Email addresses must match valid email format
- Phone numbers must match valid phone format
- Servings must be positive integers
- Times must be non-negative integers
- Boolean fields must be true/false only

## Indexing Strategy

### Primary Indexes
- All primary keys are automatically indexed
- All foreign keys are indexed for join performance

### Composite Indexes
- `(organization_id, location_id)` on recipes for location-based queries
- `(organization_id, created_at)` on recipes for organization timeline
- `(user_id, created_at)` on recipes for user activity
- `(organization_id, is_active)` on users for active user queries

### Search Indexes
- Full-text search on recipe names and descriptions
- Full-text search on ingredient names
- Index on recipe tags for tag-based filtering

## Data Migration Strategy

### Initial Schema
- Create all tables with proper constraints
- Insert predefined system roles
- Create default organization for initial setup

### Version Control
- Database migrations using versioned schema files
- Rollback capability for each migration
- Data migration scripts for schema changes

## Security Considerations

### Data Encryption
- Password hashes using bcrypt with salt rounds
- Sensitive data encryption at rest (addresses, contact info)
- JWT tokens for stateless authentication

### Access Control
- Row-level security based on organization membership
- Location-based data filtering for users
- Role-based permission enforcement

### Audit Trail
- All entity changes logged with user and timestamp
- Soft deletes for data recovery
- Version tracking for recipe changes

## Performance Considerations

### Query Optimization
- Proper indexing for common query patterns
- Pagination for large result sets
- Efficient joins using foreign key indexes

### Caching Strategy
- Redis caching for frequently accessed data
- User session caching
- Recipe metadata caching

### Data Archiving
- Soft delete strategy for data recovery
- Archive old recipe versions
- Cleanup inactive user sessions

This data model provides a solid foundation for the multi-location food service platform while maintaining data integrity, security, and performance requirements as specified in the constitution.
