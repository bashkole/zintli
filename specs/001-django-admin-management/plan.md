# Implementation Plan: Django Admin Management Interface

**Branch**: `001-django-admin-management` | **Date**: December 5, 2025 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-django-admin-management/spec.md`

## Summary

Implement a comprehensive Django admin interface for managing organizations, users, permissions, and bulk data import (products/ingredients with nutritional values) via CSV and multi-row forms. This extends the existing cookbook Django application by:

1. Registering the Organization model in admin with CRUD operations
2. Re-enabling User creation in admin with password reset link workflow
3. Re-enabling Django Groups for role-based permission management
4. Adding CSV upload interfaces for Products (Food model) and Ingredients with validation and rollback
5. Adding multi-row form interfaces for bulk data entry
6. Enhancing nutritional value management with per-100g/100ml standardization

**Technical Approach**: Leverage Django's built-in admin framework with custom ModelAdmin classes, admin actions, and inline forms. Use Django's import-export library for CSV handling with custom validation. Implement snapshot-based rollback using JSONField storage.

## Technical Context

**Language/Version**: Python 3.11 (Django 4.2)
**Primary Dependencies**: 
- Django 4.2.x (admin framework, ORM)
- django-import-export 3.x (CSV import/export with validation)
- PostgreSQL adapter (psycopg2)
- Existing: django-scopes (multi-tenancy), allauth (authentication)

**Storage**: PostgreSQL 16 (existing zintli_dev database)
**Testing**: pytest with pytest-django, Django TestCase for admin integration tests
**Target Platform**: Linux server (Docker container zintli-django on port 18080)
**Project Type**: Web application (Django backend with admin interface)
**Performance Goals**: 
- CSV imports: 500 rows in <2 minutes (SC-003)
- Admin page loads: <1 second for list views
- Bulk form submission: 10 products in <2 minutes (SC-006)

**Constraints**: 
- Must work with existing cookbook models (Organization, Space, UserSpace, Food, Ingredient, NutritionInformation)
- Must maintain django-scopes multi-tenancy (Space-based data isolation)
- Super-admin access model (all Django admin users see all organizations)
- 24-hour rollback window for CSV imports
- UTF-8 encoding support for international characters

**Scale/Scope**: 
- 10,000 row CSV uploads (FR-025)
- Hundreds of organizations
- Thousands of users across organizations
- Tens of thousands of products/ingredients

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Status**: Constitution file is a template placeholder. Proceeding with standard Django/Python best practices:

✓ **Django Admin Best Practices**: Using built-in admin framework, not reinventing the wheel
✓ **Database Integrity**: Leveraging Django ORM constraints, transactions for data safety
✓ **Security**: Password reset links (no password transmission), CSRF protection, permission checks
✓ **Testability**: Admin integration tests for each feature, CSV validation unit tests
✓ **Simplicity**: Using django-import-export instead of custom CSV parsing
✓ **No Breaking Changes**: Extending existing models, not modifying core structures

## Project Structure

### Documentation (this feature)

```text
specs/001-django-admin-management/
├── plan.md              # This file
├── research.md          # Phase 0: Technology decisions and patterns
├── data-model.md        # Phase 1: Database schema additions
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: (Minimal - admin is UI-based, not API)
│   └── csv-formats.md   # CSV upload format specifications
└── tasks.md             # Phase 2: Implementation tasks (created by /speckit.tasks)
```

### Source Code (repository root)

```text
.archive/zintli/                           # Existing Django application
├── cookbook/
│   ├── models.py                          # [EXTEND] Add CSVUploadLog model
│   ├── admin.py                           # [MAJOR UPDATE] Register Organization, re-enable User/Group, custom admins
│   ├── admin_forms.py                     # [NEW] Bulk entry formsets
│   ├── admin_resources.py                 # [NEW] django-import-export Resource classes
│   ├── admin_actions.py                   # [NEW] Custom admin actions (rollback, etc.)
│   ├── views/
│   │   └── admin_views.py                 # [NEW] Custom admin views for CSV upload
│   ├── migrations/
│   │   └── 0XXX_add_csvuploadlog.py      # [NEW] Migration for CSVUploadLog model
│   └── tests/
│       ├── test_admin_organization.py     # [NEW] Organization admin tests
│       ├── test_admin_user.py             # [NEW] User admin tests
│       ├── test_admin_csv_upload.py       # [NEW] CSV upload tests
│       ├── test_admin_bulk_forms.py       # [NEW] Bulk form tests
│       └── test_admin_nutrition.py        # [NEW] Nutritional value tests
│
├── recipes/
│   ├── settings.py                        # [MINOR UPDATE] Add django-import-export to INSTALLED_APPS
│   └── urls.py                            # [MINOR UPDATE] Add admin CSV upload URL patterns if needed
│
└── requirements.txt                       # [UPDATE] Add django-import-export
```

**Structure Decision**: Single Django application (`cookbook`) within the existing `.archive/zintli/` codebase. All admin customizations are added to the cookbook app using Django's standard admin extension patterns. No new apps needed - this is admin interface enhancement, not new domain functionality.

## Complexity Tracking

> No Constitution violations to justify. All design choices align with Django best practices and project standards.

## Phase 0: Research

**Status**: Complete (see [research.md](./research.md))

Key research areas:
1. django-import-export library capabilities and CSV validation patterns
2. Django admin bulk actions and custom admin views
3. Django formset patterns for multi-row forms
4. Snapshot-based rollback implementation strategies
5. Password reset token generation and email integration
6. Admin permission handling for super-admin access model

## Phase 1: Design & Contracts

**Status**: Complete

### Data Model

See [data-model.md](./data-model.md) for complete entity definitions.

**Summary**:
- **CSVUploadLog** (new model): Tracks all CSV uploads with status, counts, errors, and rollback snapshots
- **Organization** (extend admin): Already exists, needs ModelAdmin registration
- **User/Group** (extend admin): Already exist, need re-enabling in admin
- **Food/Ingredient** (extend admin): Already exist, need CSV import Resources
- **NutritionInformation** (extend admin): Already exists, needs per-100g/100ml normalization logic

### API Contracts

See [contracts/csv-formats.md](./contracts/csv-formats.md) for CSV specifications.

**Note**: This feature is primarily UI-based (Django admin). No REST API contracts needed. The "contracts" are:
1. CSV file format specifications for Products and Ingredients
2. Admin URL patterns (standard Django admin URLs)
3. Email templates for password reset links

### Quickstart Guide

See [quickstart.md](./quickstart.md) for developer setup and testing instructions.

## Phase 2: Task Breakdown

**Status**: Pending - run `/speckit.tasks` to generate detailed implementation tasks.

Expected task categories:
1. Database: Add CSVUploadLog model and migration
2. Admin Registration: Organization, User (re-enable), Groups (re-enable)
3. CSV Import: Resources, validation, upload views, error reporting
4. Bulk Forms: Formsets for multi-row entry
5. Rollback: Snapshot creation, restore logic, admin action
6. Nutritional Standardization: Per-100g/100ml conversion logic
7. Testing: Admin integration tests, CSV validation tests
8. Documentation: Admin user guide, CSV format documentation

## Dependencies

### External Libraries
- **django-import-export**: CSV import/export framework
  - Why: Mature, well-tested library with validation hooks
  - Version: 3.x (compatible with Django 4.2)
  - Alternative considered: Custom CSV parsing - rejected for maintenance burden

### Internal Dependencies
- **cookbook.models**: Organization, Space, User, UserSpace, Food, Ingredient, Unit, NutritionInformation
- **allauth**: User authentication and email sending (for password reset links)
- **django-scopes**: Multi-tenancy support (Space-based scoping)

### Database Dependencies
- PostgreSQL JSONField for storing rollback snapshots
- Existing indexes on Organization.name, User.email (unique constraints)

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| CSV imports with 10k rows may timeout | High | Implement chunked processing with progress tracking (FR-026) |
| Rollback snapshots may consume significant storage | Medium | 24-hour retention limit, cleanup job, compress JSON |
| Concurrent admin edits may cause data conflicts | Medium | Last-write-wins with modified timestamp warnings (documented in edge cases) |
| Password reset emails may be marked as spam | Medium | Use proper email configuration (SPF, DKIM), clear sender identity |
| django-import-export version compatibility | Low | Pin version in requirements.txt, test upgrade path |

## Rollout Strategy

1. **Phase 1 (P1 - Organization Management)**: 
   - Deploy Organization admin
   - Test with existing organizations
   - Validate super-admin access model

2. **Phase 2 (P2 - User Management)**:
   - Enable User creation in admin
   - Implement password reset workflow
   - Test user onboarding flow

3. **Phase 3 (P3 - Permissions)**:
   - Re-enable Groups in admin
   - Create default roles (Procurement Manager, Location Manager, etc.)
   - Test permission enforcement

4. **Phase 4 (P4 - CSV Upload)**:
   - Deploy CSV import for Products
   - Test with sample datasets (100, 500, 1000 rows)
   - Deploy CSV import for Ingredients

5. **Phase 5 (P5 - Bulk Forms)**:
   - Deploy multi-row forms
   - Test usability with 5-10 items

6. **Phase 6 (P6 - Nutritional Values)**:
   - Implement per-100g/100ml standardization
   - Migrate existing nutritional data

**Rollback Plan**: Each phase can be rolled back independently via database migration rollback. CSV upload rollback feature provides data-level rollback.

## Success Metrics

Directly from spec Success Criteria (SC-001 to SC-010):
- Organization creation: <30 seconds (SC-001)
- User creation: <1 minute (SC-002)
- CSV 500 products: <2 minutes (SC-003)
- CSV import success rate: 95% (SC-004)
- Role definition: <2 minutes for 10 permissions (SC-005)
- Bulk form 10 products: 5x faster than individual (SC-006)
- Feature completeness: 100% (SC-007)
- CSV error clarity: Fix and re-upload in one retry (SC-008)
- Zero data loss (SC-009)
- Complete onboarding workflow: <10 minutes (SC-010)

## Next Steps

1. **Review this plan**: Validate technical approach and structure decisions
2. **Generate tasks**: Run `/speckit.tasks` to break down into implementation tasks
3. **Setup environment**: Follow [quickstart.md](./quickstart.md) for development setup
4. **Begin Phase 1**: Start with Organization admin registration (P1 priority)
