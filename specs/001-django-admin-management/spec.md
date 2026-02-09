# Feature Specification: Django Admin Management Interface

**Feature Branch**: `001-django-admin-management`  
**Created**: December 5, 2025  
**Status**: Draft  
**Input**: User description: "Complete Django admin interface for managing organizations, users, permissions, and bulk uploading product/ingredient data with nutritional values via forms or CSV"

## Clarifications

### Session 2025-12-05

- Q: How should initial user passwords be handled when administrators create new users? → A: System generates a password reset link sent via email, user sets their own password on first access
- Q: How should the system handle CSV rows where the product/ingredient name already exists for that organization? → A: Skip the duplicate and report as warning (not error), but allow updates if an "update_existing" flag is set
- Q: Should the system provide the ability to rollback/undo a CSV import after it completes successfully? → A: Yes - provide rollback within 24 hours of import, storing original state before changes
- Q: What level of access should Django admin users have across organizations? → A: Django admins are super-admins with access to all organizations (platform administrators)
- Q: How should nutritional values be standardized across different products? → A: All nutritional values stored per 100g/100ml (metric standard), leveraging existing unit equivalences (e.g., 1 egg = 50g) for conversion

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Organization Management (Priority: P1)

Platform administrators (Django super-admins with access to all organizations) need to create, view, update, and delete organizations through the Django admin interface to manage multi-tenant accounts efficiently. Each organization represents a distinct company or business entity that will have its own users, locations, and data.

**Why this priority**: Organizations are the foundational entity for the entire multi-tenant system. Without proper organization management, administrators cannot onboard new clients or manage existing accounts. This is the most critical feature as all other entities depend on organizations.

**Independent Test**: Can be fully tested by logging into Django admin, navigating to the Organizations section, creating a new organization with name and description, editing it, viewing the list, and deleting test organizations. Delivers immediate value by allowing platform setup.

**Acceptance Scenarios**:

1. **Given** an admin is logged into Django admin, **When** they navigate to the Organizations section, **Then** they see a list of all organizations with columns for name, status, created date, and actions
2. **Given** an admin clicks "Add Organization", **When** they fill in name and description and save, **Then** a new organization is created and appears in the list
3. **Given** an admin views an organization, **When** they click edit and modify the name, **Then** the changes are saved and reflected in the list
4. **Given** an admin selects an inactive organization, **When** they change status to inactive, **Then** the organization is marked inactive and its users cannot log in
5. **Given** an admin attempts to delete an organization with existing users, **When** they confirm deletion, **Then** system prompts for confirmation about cascading effects

---

### User Story 2 - User Management with Organization Assignment (Priority: P2)

Platform administrators need to create users, assign them to organizations, set their roles, and manage their account status to control access to the platform.

**Why this priority**: After organizations exist, administrators need to populate them with users. This is the second most critical feature for platform operation and user onboarding.

**Independent Test**: Can be fully tested by creating an organization first (from P1), then creating users assigned to that organization, assigning roles, and verifying login access. Delivers value by enabling user onboarding.

**Acceptance Scenarios**:

1. **Given** an admin is adding a new user, **When** they fill in email, name, organization, and role, **Then** the user is created and a password reset link is sent via email for the user to set their own password
2. **Given** an admin views the user list, **When** they apply filters for organization or role, **Then** only matching users are displayed
3. **Given** an admin edits a user, **When** they change the assigned organization, **Then** the user's access is updated to the new organization's data
4. **Given** an admin deactivates a user, **When** the user attempts to log in, **Then** they receive an "account disabled" message
5. **Given** an admin views a user's details, **When** they view assigned locations, **Then** all locations the user can access are listed

---

### User Story 3 - Permission and Role Management (Priority: P3)

Platform administrators need to define custom roles with specific permissions and assign these roles to users to implement role-based access control across the platform.

**Why this priority**: While basic user creation can work with default roles, custom role management provides fine-grained control over user capabilities and is essential for enterprise deployments.

**Independent Test**: Can be fully tested by creating custom roles (e.g., "Procurement Manager", "Location Manager"), assigning permissions, and verifying that users with those roles have appropriate access. Delivers value by enabling proper access control.

**Acceptance Scenarios**:

1. **Given** an admin creates a new role, **When** they specify permissions for viewing/editing recipes, products, and reports, **Then** the role is saved with those permissions
2. **Given** an admin assigns a role to a user, **When** the user logs in, **Then** they see only the features allowed by their role
3. **Given** an admin views all roles, **When** they see the list, **Then** each role shows assigned permissions and user count
4. **Given** an admin edits role permissions, **When** they remove a permission, **Then** all users with that role immediately lose that capability
5. **Given** an admin attempts to delete a role, **When** users are currently assigned to it, **Then** system prevents deletion and suggests reassignment

---

### User Story 4 - Bulk CSV Upload for Products and Ingredients (Priority: P4)

Platform administrators and data managers need to import large datasets of products, ingredients, and nutritional information via CSV files to efficiently populate the system with catalog data.

**Why this priority**: Bulk data import is essential for initial system setup and ongoing data maintenance, but organizations and users must exist first. This enables rapid data population versus manual entry.

**Independent Test**: Can be fully tested by preparing a CSV file with product/ingredient data including nutritional values, uploading it through Django admin, reviewing validation results, and confirming imported records appear correctly. Delivers value by reducing data entry time from hours to minutes.

**Acceptance Scenarios**:

1. **Given** an admin accesses the Product Import section, **When** they upload a valid CSV file with columns (name, category, unit, price, supplier), **Then** all rows are imported and appear in the product list
2. **Given** an admin uploads a CSV with nutritional data, **When** the file includes calories, protein, carbs, fat, fiber, sodium columns, **Then** nutritional information is linked to each product
3. **Given** an admin uploads a CSV with errors, **When** validation detects missing required fields, **Then** an error report shows which rows failed and why
4. **Given** an admin uploads a CSV with duplicate product names, **When** the "update_existing" flag is not set, **Then** duplicates are skipped with warnings, and when the flag is set, **Then** existing products are updated
5. **Given** an admin uploads a large CSV (1000+ rows), **When** import is in progress, **Then** a progress indicator shows percentage complete
6. **Given** an admin completes an import, **When** they view the import history, **Then** they see a log with file name, upload date, success/failure/warning counts, and details
7. **Given** an admin views a completed import (less than 24 hours old), **When** they click "Rollback Import", **Then** all changes from that import are reversed and original data is restored

---

### User Story 5 - Form-Based Bulk Upload for Products and Ingredients (Priority: P5)

Platform administrators need to add multiple products or ingredients in a single form session without uploading CSV files, providing a middle ground between single-item entry and CSV import.

**Why this priority**: While CSV handles large datasets and single forms handle individual items, a multi-item form provides flexibility for medium-sized data entry tasks without file preparation overhead.

**Independent Test**: Can be fully tested by accessing a bulk-add form, entering 5-10 products with basic details and nutritional values, saving, and confirming all items appear in the database. Delivers value by improving data entry efficiency for moderate datasets.

**Acceptance Scenarios**:

1. **Given** an admin accesses the "Add Multiple Products" form, **When** they see the interface, **Then** there are 5 empty rows with fields for name, category, unit, and nutritional values
2. **Given** an admin fills in 3 products, **When** they click "Add More Rows", **Then** 5 additional empty rows appear
3. **Given** an admin fills in multiple products with validation errors, **When** they submit, **Then** only valid rows are saved and errors are highlighted for correction
4. **Given** an admin fills in ingredient data, **When** they select "Link to existing products", **Then** a searchable dropdown allows product associations
5. **Given** an admin completes bulk entry, **When** they save successfully, **Then** a confirmation message shows count of items added and provides a link to view them

---

### User Story 6 - Nutritional Value Management (Priority: P6)

Platform administrators need to view, add, edit, and delete nutritional information for food items and ingredients to maintain accurate nutritional data for recipe costing and menu compliance.

**Why this priority**: Nutritional data enhances product information but is not critical for basic platform operation. It supports regulatory compliance and health-conscious menu planning.

**Independent Test**: Can be fully tested by selecting an ingredient, adding nutritional values (calories, protein, carbs, fat, fiber, sodium), saving, and verifying the data displays correctly in product views. Delivers value by enabling nutritional tracking.

**Acceptance Scenarios**:

1. **Given** an admin views a product, **When** they click "Edit Nutritional Info", **Then** they see fields for calories, protein, carbs, fat, fiber, sodium with units labeled as "per 100g" or "per 100ml"
2. **Given** an admin enters nutritional values, **When** they save, **Then** values are stored normalized to per-100g/100ml standard, using existing unit equivalences for conversion
3. **Given** an admin views products list, **When** they add a "Has Nutrition Data" filter, **Then** they see only products with complete nutritional information
4. **Given** an admin bulk updates nutritional data, **When** they upload a CSV with product IDs and nutrition columns, **Then** existing products are updated with new values
5. **Given** an admin views nutritional data, **When** values are missing, **Then** clear indicators show which fields need completion

---

### Edge Cases

- What happens when an admin attempts to upload a CSV file with 10,000+ rows? System should process in batches and provide progress updates to prevent timeout errors
- How does the system handle duplicate organization names? System should prevent creation and display a clear error message suggesting unique naming
- What happens when a user is assigned to an organization that gets deleted while they're logged in? System should invalidate their session and redirect to login with an appropriate message
- How does system handle CSV files with different column orders or missing optional columns? System should use header row mapping and treat missing optional columns as empty values
- What happens when nutritional values exceed reasonable bounds (e.g., 10,000 calories per serving)? System should warn but allow submission with admin confirmation
- How does system handle concurrent edits to the same organization or user? Last-write-wins approach with a warning if the record was modified since viewing
- What happens when role permissions are changed while users are actively using the system? Changes take effect on their next page load or action
- How does system handle CSV uploads with special characters, accents, or non-Latin scripts? System should support UTF-8 encoding and preserve all characters
- What happens when an admin attempts to create a user with an email already in use? System prevents creation and suggests viewing the existing user
- How does system handle ingredient/product relationships when a product is deleted? System should prevent deletion if ingredients reference it, or offer cascading options

## Requirements *(mandatory)*

### Functional Requirements

#### Organization Management
- **FR-001**: System MUST provide a Django admin interface for Organizations with list, add, edit, delete, and search capabilities
- **FR-001a**: System MUST grant Django admin users (super-admins) access to all organizations across the platform
- **FR-002**: System MUST display organization fields: name, description, domain, active status, created date, created by
- **FR-003**: System MUST prevent duplicate organization names within the system
- **FR-004**: System MUST allow filtering organizations by active/inactive status
- **FR-005**: System MUST show user count for each organization in the list view
- **FR-006**: System MUST require confirmation before deleting an organization with existing data

#### User Management
- **FR-007**: System MUST restore the ability to add users through Django admin (currently disabled)
- **FR-008**: System MUST require email, first name, last name, organization, and role when creating users
- **FR-008a**: System MUST send a password reset link via email when creating new users, allowing them to set their own password on first access
- **FR-009**: System MUST validate email addresses are unique across the system
- **FR-010**: System MUST allow filtering users by organization, role, and active status
- **FR-011**: System MUST display user's organization and assigned locations in the admin detail view
- **FR-012**: System MUST provide bulk actions for activating/deactivating multiple users
- **FR-013**: System MUST allow searching users by name, email, or organization name

#### Permission and Role Management
- **FR-014**: System MUST re-enable Django Groups in admin for role management
- **FR-015**: System MUST allow administrators to create custom roles with descriptive names
- **FR-016**: System MUST provide a permission selection interface grouped by feature area (recipes, products, orders, reports)
- **FR-017**: System MUST display which users are assigned to each role
- **FR-018**: System MUST prevent deletion of roles that are currently assigned to users
- **FR-019**: System MUST show effective permissions for a user based on their assigned roles

#### CSV Bulk Upload
- **FR-020**: System MUST provide a CSV upload interface in Django admin for Products
- **FR-021**: System MUST provide a CSV upload interface in Django admin for Ingredients
- **FR-022**: System MUST validate CSV file format and required columns before processing
- **FR-023**: System MUST support CSV files with headers: name, category, unit, price, supplier_id, preferred_unit for Products
- **FR-024**: System MUST support CSV files with nutritional headers: calories, protein, carbs, fat, fiber, sodium
- **FR-025**: System MUST process CSV files with up to 10,000 rows
- **FR-026**: System MUST display upload progress for files with more than 100 rows
- **FR-027**: System MUST generate a detailed error report for rows that fail validation
- **FR-028**: System MUST show success count, error count, warning count, and allow downloading error CSV for correction
- **FR-028a**: System MUST skip duplicate product/ingredient names and report them as warnings (not errors) unless an "update_existing" option is enabled
- **FR-028b**: System MUST provide an "update_existing" option in the CSV upload interface to allow updating existing records by name
- **FR-028c**: System MUST provide rollback capability for CSV imports within 24 hours of completion
- **FR-028d**: System MUST store the original state of modified/deleted records before applying CSV changes to enable rollback
- **FR-028e**: System MUST display a "Rollback Import" action for imports less than 24 hours old in the import history view
- **FR-029**: System MUST allow admin users to specify which organization the uploaded products belong to (via dropdown or pre-selected context)
- **FR-030**: System MUST support UTF-8 encoding for international characters in CSV files

#### Form-Based Bulk Upload
- **FR-031**: System MUST provide a multi-row form for adding multiple products in one submission
- **FR-032**: System MUST provide a multi-row form for adding multiple ingredients in one submission
- **FR-033**: System MUST allow administrators to add/remove rows dynamically in bulk entry forms
- **FR-034**: System MUST validate each row independently and highlight rows with errors
- **FR-035**: System MUST save all valid rows even if some rows have validation errors
- **FR-036**: System MUST display a summary after submission showing successful and failed row counts
- **FR-037**: System MUST pre-populate dropdown fields for categories, units, and suppliers
- **FR-038**: System MUST support adding nutritional values inline for each product/ingredient row

#### Nutritional Value Management
- **FR-039**: System MUST display nutritional information in the Product and Ingredient admin views
- **FR-040**: System MUST allow editing nutritional values: calories (kcal), protein (g), carbs (g), fat (g), fiber (g), sodium (mg)
- **FR-041**: System MUST validate nutritional values are non-negative numbers
- **FR-042**: System MUST store all nutritional values normalized to per-100g or per-100ml metric standard
- **FR-042a**: System MUST leverage existing unit equivalences (e.g., 1 egg = 50g) to convert nutritional data to the 100g/100ml standard
- **FR-043**: System MUST provide a filter to show products/ingredients with or without nutritional data
- **FR-044**: System MUST allow bulk updating nutritional information via CSV using product IDs or names as keys

### Key Entities

- **Organization**: Represents a business entity with name, description, domain, active status, and creation audit fields. Related to users, locations, products, and recipes. Already exists in models but not registered in admin.

- **User**: Represents platform users with authentication credentials, personal info (email, first/last name), organization assignment, role, and account status. Extends Django's User model via UserSpace for multi-tenancy.

- **Role/Group**: Represents permission sets that can be assigned to users. Django's built-in Group model provides this functionality but is currently unregistered from admin.

- **Product**: Represents purchasable food items with name, category, preferred unit, pricing, supplier reference, organization scope, and optional nutritional data. Uses the Food model from cookbook app.

- **Ingredient**: Represents food items used in recipes with quantity, unit, food reference, and nutritional information. Links to Food and Unit models with recipe associations.

- **NutritionInformation**: Stores nutritional data including fats, carbohydrates, proteins, calories, and source attribution, normalized to per-100g/100ml metric standard. Already exists in models and registered in admin.

- **CSVUploadLog**: New entity to track bulk uploads with file name, upload timestamp, user who uploaded, organization, record counts (total, success, failed, warnings), error details, rollback status, and snapshot of original data for rollback capability (retained for 24 hours) for audit purposes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Platform administrators can create a new organization with all required fields in under 30 seconds
- **SC-002**: Platform administrators can create and configure a new user with organization and role assignment in under 1 minute
- **SC-003**: Data managers can successfully upload and import a CSV file with 500 products including nutritional data in under 2 minutes
- **SC-004**: System processes CSV imports with 95% success rate for properly formatted files
- **SC-005**: Administrators can define a new role with 10 specific permissions in under 2 minutes
- **SC-006**: Bulk form entry enables adding 10 products 5x faster than individual form submissions (2 minutes vs 10 minutes)
- **SC-007**: 100% of required admin features (organizations, users with roles, bulk uploads, nutritional data) are accessible through Django admin interface
- **SC-008**: CSV upload error reports provide clear, actionable information allowing users to fix and re-upload within one retry
- **SC-009**: Zero data loss occurs during organization or user management operations
- **SC-010**: Platform administrators successfully complete typical onboarding workflow (create organization, add 3 users with different roles, upload 100 products) in under 10 minutes
