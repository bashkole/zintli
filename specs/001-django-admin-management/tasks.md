# Tasks: Django Admin Management Interface

**Input**: Design documents from `/specs/001-django-admin-management/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are included per quickstart.md specification for admin integration testing.

**Organization**: Tasks are grouped by user story (P1-P6 from spec.md) to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US6 for user stories)
- Include exact file paths in descriptions

## Path Conventions

- **Django project**: `.archive/zintli/cookbook/` for main code
- **Tests**: `.archive/zintli/cookbook/tests/`
- **Migrations**: `.archive/zintli/cookbook/migrations/`
- **Settings**: `.archive/zintli/recipes/settings.py`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, dependency installation, and basic structure

- [x] T001 Add django-import-export==3.3.1 to `.archive/zintli/requirements.txt`
- [x] T002 Add 'import_export' to INSTALLED_APPS in `.archive/zintli/recipes/settings.py`
- [x] T003 Rebuild Docker image: `docker-compose build django`
- [x] T004 Verify django-import-export installed in Django container

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Create CSVUploadLog model in `.archive/zintli/cookbook/models.py` per data-model.md (upload_type, file_name, file_size, status, rollback_snapshot, etc.)
- [x] T006 Create migration for CSVUploadLog: `python manage.py makemigrations cookbook --name add_csvuploadlog`
- [x] T007 Apply CSVUploadLog migration: `python manage.py migrate cookbook`
- [x] T008 [P] Create `.archive/zintli/cookbook/admin_resources.py` for import-export Resources (FoodResource, IngredientResource)
- [x] T009 [P] Create `.archive/zintli/cookbook/admin_forms.py` for bulk entry formsets (FoodFormSet, IngredientFormSet)
- [x] T010 [P] Create `.archive/zintli/cookbook/admin_actions.py` for custom admin actions (rollback_csv_import)
- [x] T011 [P] Create password reset email template in `.archive/zintli/cookbook/templates/admin/password_reset_email.html`
- [x] T012 [P] Implement send_password_reset_email() function in `.archive/zintli/cookbook/utils.py`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Organization Management (Priority: P1) 🎯 MVP

**Goal**: Enable Django admins to create, view, update, and delete organizations through admin interface

**Independent Test**: Login to Django admin (localhost:18080/admin), navigate to Organizations, create/edit/delete organization, verify list displays name/status/created date/user count

### Tests for User Story 1

- [x] T013 [P] [US1] Create test file `.archive/zintli/cookbook/tests/test_admin_organization.py`
- [x] T014 [P] [US1] Write test: admin can access organization list view
- [x] T015 [P] [US1] Write test: admin can create organization with name and description
- [x] T016 [P] [US1] Write test: admin can edit organization name
- [x] T017 [P] [US1] Write test: admin can mark organization inactive
- [x] T018 [P] [US1] Write test: organization deletion shows confirmation for cascading effects
- [x] T019 [P] [US1] Write test: organization list shows user count column

### Implementation for User Story 1

- [x] T020 [US1] Create OrganizationAdmin class in `.archive/zintli/cookbook/admin.py` with list_display, list_filter, search_fields
- [x] T021 [US1] Add user_count() method to OrganizationAdmin showing related user count
- [x] T022 [US1] Add get_queryset() with prefetch_related('users') for performance
- [x] T023 [US1] Register Organization model: `admin.site.register(Organization, OrganizationAdmin)`
- [ ] T024 [US1] Test: Restart Django container and verify Organizations appears in admin sidebar
- [ ] T025 [US1] Test: Create test organization via admin interface
- [ ] T026 [US1] Test: Verify all 5 acceptance scenarios from spec.md
- [ ] T027 [US1] Run pytest for US1: `pytest .archive/zintli/cookbook/tests/test_admin_organization.py -v`

**Checkpoint**: At this point, User Story 1 (Organization Management) should be fully functional and testable independently

---

## Phase 4: User Story 2 - User Management (Priority: P2)

**Goal**: Enable Django admins to create users with password reset workflow, assign to organizations, manage roles and account status

**Independent Test**: Create organization (US1), then create user via admin, verify password reset email sent, verify user appears in list with org/role filters working

### Tests for User Story 2

- [x] T028 [P] [US2] Create test file `.archive/zintli/cookbook/tests/test_admin_user.py`
- [x] T029 [P] [US2] Write test: admin can create user with email, name, organization, role
- [x] T030 [P] [US2] Write test: password reset email sent on user creation (mock email backend)
- [x] T031 [P] [US2] Write test: user created with unusable password
- [x] T032 [P] [US2] Write test: admin can filter users by organization
- [x] T033 [P] [US2] Write test: admin can filter users by role
- [x] T034 [P] [US2] Write test: admin can deactivate user
- [x] T035 [P] [US2] Write test: user list shows organization and assigned locations

### Implementation for User Story 2

- [x] T036 [US2] Remove has_add_permission() override from CustomUserAdmin in `.archive/zintli/cookbook/admin.py` (lines 26-27)
- [x] T037 [US2] Add save_model() method to CustomUserAdmin to handle new user creation
- [x] T038 [US2] In save_model(): Set unusable password for new users with obj.set_unusable_password()
- [x] T039 [US2] In save_model(): Call send_password_reset_email(obj) after user creation
- [x] T040 [US2] Add UserSpaceInline to CustomUserAdmin for viewing organization assignments
- [x] T041 [US2] Add list_filter for organization (via UserSpace), role (groups), is_active
- [x] T042 [US2] Add get_queryset() with select_related('userspace__space__organization')
- [ ] T043 [US2] Test: Restart Django and verify "Add User" button appears in admin
- [ ] T044 [US2] Test: Create test user, verify password reset email in logs/console
- [ ] T045 [US2] Test: Verify all 5 acceptance scenarios from spec.md
- [ ] T046 [US2] Run pytest for US2: `pytest .archive/zintli/cookbook/tests/test_admin_user.py -v`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Permission & Role Management (Priority: P3)

**Goal**: Enable Django admins to create custom roles (Groups) with specific permissions and assign to users

**Independent Test**: Create custom group (e.g., "Procurement Managers"), assign permissions for recipes/products, assign group to user, verify user only sees allowed features

### Tests for User Story 3

- [x] T047 [P] [US3] Create test file `.archive/zintli/cookbook/tests/test_admin_permissions.py`
- [x] T048 [P] [US3] Write test: admin can create group with custom name
- [x] T049 [P] [US3] Write test: admin can assign permissions to group
- [x] T050 [P] [US3] Write test: group list shows assigned permissions and user count
- [x] T051 [P] [US3] Write test: admin can assign group to user
- [x] T052 [P] [US3] Write test: cannot delete group with assigned users
- [x] T053 [P] [US3] Write test: editing group permissions affects all users immediately

### Implementation for User Story 3

- [x] T054 [US3] Remove `admin.site.unregister(Group)` line from `.archive/zintli/cookbook/admin.py` (line 33)
- [x] T055 [US3] Create CustomGroupAdmin class in `.archive/zintli/cookbook/admin.py`
- [x] T056 [US3] Add user_count() method to CustomGroupAdmin showing assigned user count
- [x] T057 [US3] Add list_display with name and user_count
- [x] T058 [US3] Add filter_horizontal for permissions (Django default provides this)
- [x] T059 [US3] Register Group with CustomGroupAdmin: `admin.site.register(Group, CustomGroupAdmin)`
- [x] T060 [US3] Update CustomUserAdmin to show groups in list_display
- [x] T061 [US3] Add filter_horizontal for groups in CustomUserAdmin
- [ ] T062 [US3] Test: Restart Django and verify Groups appears in admin
- [ ] T063 [US3] Test: Create test group "Procurement Managers" with view/edit product permissions
- [ ] T064 [US3] Test: Verify all 5 acceptance scenarios from spec.md
- [ ] T065 [US3] Run pytest for US3: `pytest .archive/zintli/cookbook/tests/test_admin_permissions.py -v`

**Checkpoint**: User Stories 1, 2, AND 3 should all work independently

---

## Phase 6: User Story 4 - Bulk CSV Upload (Priority: P4)

**Goal**: Enable CSV upload for products/ingredients with validation, error reporting, and 24-hour rollback capability

**Independent Test**: Prepare sample CSV with 10-50 products including nutritional data, upload via admin, verify import success/errors, test rollback feature

### Tests for User Story 4

- [x] T066 [P] [US4] Create test file `.archive/zintli/cookbook/tests/test_admin_csv_upload.py`
- [x] T067 [P] [US4] Write test: valid CSV imports all products successfully
- [x] T068 [P] [US4] Write test: CSV with errors generates detailed error report
- [x] T069 [P] [US4] Write test: duplicate products skipped with warnings (update_existing=False)
- [x] T070 [P] [US4] Write test: duplicate products updated (update_existing=True)
- [x] T071 [P] [US4] Write test: nutritional data normalized to per-100g/100ml
- [x] T072 [P] [US4] Write test: rollback restores original data within 24 hours
- [x] T073 [P] [US4] Write test: rollback unavailable after 24 hours
- [x] T074 [P] [US4] Write test: import progress indicator for large files (>100 rows)

### Implementation for User Story 4

- [x] T075 [P] [US4] Implement FoodResource class in `.archive/zintli/cookbook/admin_resources.py` with Meta, fields, import_id_fields
- [x] T076 [P] [US4] Add before_import_row() to FoodResource for custom validation
- [x] T077 [P] [US4] Add after_import_row() to FoodResource for nutritional normalization
- [x] T078 [P] [US4] Add skip_row() to FoodResource for duplicate handling based on update_existing flag
- [x] T079 [P] [US4] Implement IngredientResource class in `.archive/zintli/cookbook/admin_resources.py`
- [x] T080 [P] [US4] Add ForeignKeyWidget for food lookup in IngredientResource
- [x] T081 [US4] Update FoodAdmin to inherit from ImportExportModelAdmin in `.archive/zintli/cookbook/admin.py`
- [x] T082 [US4] Set resource_class = FoodResource on FoodAdmin
- [x] T083 [US4] Add get_import_form_class() to customize upload form (organization dropdown, update_existing checkbox)
- [x] T084 [US4] Update IngredientAdmin to inherit from ImportExportModelAdmin
- [x] T085 [US4] Set resource_class = IngredientResource on IngredientAdmin
- [x] T086 [US4] Implement create_rollback_snapshot() method in CSVUploadLog model
- [x] T087 [US4] Implement perform_rollback() method in CSVUploadLog model
- [x] T088 [US4] Create rollback_csv_import admin action in `.archive/zintli/cookbook/admin_actions.py`
- [x] T089 [US4] Register CSVUploadLog in admin with CSVUploadLogAdmin
- [x] T090 [US4] Add rollback action to CSVUploadLogAdmin with 24-hour age check
- [x] T091 [US4] Create sample CSV files in `.archive/zintli/cookbook/fixtures/sample_products.csv`
- [x] T092 [US4] Create sample CSV with errors in `.archive/zintli/cookbook/fixtures/sample_products_errors.csv`
- [ ] T093 [US4] Test: Upload sample_products.csv, verify 100% success
- [ ] T094 [US4] Test: Upload sample_products_errors.csv, verify error report
- [ ] T095 [US4] Test: Upload with duplicates, verify warnings
- [ ] T096 [US4] Test: Upload large file (500 rows), verify progress indicator and <2 min import time
- [ ] T097 [US4] Test: Perform rollback, verify data restored
- [ ] T098 [US4] Test: Verify all 7 acceptance scenarios from spec.md
- [ ] T099 [US4] Run pytest for US4: `pytest .archive/zintli/cookbook/tests/test_admin_csv_upload.py -v`

**Checkpoint**: CSV import with rollback should be fully functional

---

## Phase 7: User Story 5 - Form-Based Bulk Upload (Priority: P5)

**Goal**: Enable multi-row form for bulk entry of 5-10 products/ingredients without CSV preparation

**Independent Test**: Access bulk-add form, enter 5 products with basic data and nutrition values, save, verify all 5 appear in database

### Tests for User Story 5

- [x] T100 [P] [US5] Create test file `.archive/zintli/cookbook/tests/test_admin_bulk_forms.py`
- [x] T101 [P] [US5] Write test: bulk form displays 5 empty rows initially
- [x] T102 [P] [US5] Write test: "Add More Rows" button adds 5 additional rows
- [x] T103 [P] [US5] Write test: valid rows saved, invalid rows highlighted with errors
- [x] T104 [P] [US5] Write test: confirmation message shows count of items added
- [x] T105 [P] [US5] Write test: ingredient bulk form allows food lookup/association

### Implementation for User Story 5

- [x] T106 [P] [US5] Create FoodBulkFormSet in `.archive/zintli/cookbook/admin_forms.py` using modelformset_factory
- [x] T107 [P] [US5] Set extra=5, can_delete=True on FoodBulkFormSet
- [x] T108 [P] [US5] Create IngredientBulkFormSet in `.archive/zintli/cookbook/admin_forms.py`
- [x] T109 [P] [US5] Add ForeignKeyWidget for food dropdown in IngredientBulkFormSet
- [x] T110 [US5] Create bulk_add_food_view() in FoodAdmin in `.archive/zintli/cookbook/admin.py`
- [x] T111 [US5] Handle POST with formset validation and bulk save in bulk_add_food_view()
- [x] T112 [US5] Create template `.archive/zintli/cookbook/templates/admin/bulk_add_food.html` with formset rendering
- [x] T113 [US5] Add JavaScript for "Add 5 More Rows" button in template
- [x] T114 [US5] Add URL pattern for bulk_add_food_view in FoodAdmin.get_urls()
- [x] T115 [US5] Create bulk_add_ingredient_view() in IngredientAdmin
- [x] T116 [US5] Create template `.archive/zintli/cookbook/templates/admin/bulk_add_ingredient.html`
- [x] T117 [US5] Add URL pattern for bulk_add_ingredient_view in IngredientAdmin.get_urls()
- [ ] T118 [US5] Test: Access bulk-add form, verify 5 empty rows
- [ ] T119 [US5] Test: Fill 3 rows, save, verify 3 products created
- [ ] T120 [US5] Test: Fill rows with validation errors, verify errors highlighted
- [ ] T121 [US5] Test: Click "Add More Rows", verify 5 more rows appear
- [ ] T122 [US5] Test: Verify all 5 acceptance scenarios from spec.md
- [ ] T123 [US5] Run pytest for US5: `pytest .archive/zintli/cookbook/tests/test_admin_bulk_forms.py -v`

**Checkpoint**: Bulk form entry should work for moderate datasets (5-10 items)

**Checkpoint**: Bulk form entry should work for moderate datasets (5-10 items)

---

## Phase 8: User Story 6 - Nutritional Value Management (Priority: P6)

**Goal**: Enable viewing, editing, and managing nutritional information with per-100g/100ml standardization

**Independent Test**: Select product, add nutritional values (calories, protein, carbs, fat, fiber, sodium), save, verify displayed as "per 100g"

### Tests for User Story 6

- [x] T124 [P] [US6] Create test file `.archive/zintli/cookbook/tests/test_admin_nutrition.py`
- [x] T125 [P] [US6] Write test: nutritional form shows "per 100g" labels
- [x] T126 [P] [US6] Write test: nutritional values validated as non-negative
- [x] T127 [P] [US6] Write test: values normalized to per-100g using UnitConversion
- [x] T128 [P] [US6] Write test: filter shows products with/without nutritional data
- [x] T129 [P] [US6] Write test: CSV bulk update for nutritional data works

### Implementation for User Story 6

- [x] T130 [P] [US6] Add NutritionalValueNormalizer class in `.archive/zintli/cookbook/utils.py`
- [x] T131 [P] [US6] Implement normalize_to_100g() method using UnitConversion lookups
- [x] T132 [P] [US6] Implement save_nutrition() method with normalization logic
- [x] T133 [US6] Update NutritionInformationAdmin in `.archive/zintli/cookbook/admin.py`
- [x] T134 [US6] Add list_display for calories, proteins, carbohydrates, fats with "per 100g" suffix
- [x] T135 [US6] Add list_filter for has_nutrition_data (custom filter)
- [x] T136 [US6] Create NutritionInformationInline for FoodAdmin
- [x] T137 [US6] Add inline editing of nutrition values in Food admin detail view
- [x] T138 [US6] Update FoodResource to handle nutritional columns with normalization
- [x] T139 [US6] Add validation in before_import_row() to require nutrition_amount and nutrition_unit if any nutrition column present
- [x] T140 [US6] Create custom form field labels with "(per 100g)" suffix
- [x] T141 [US6] Test: Add nutrition to product via admin form, verify per-100g label
- [ ] T142 [US6] Test: Add nutrition with amount=50g, verify stored as per-100g
- [ ] T143 [US6] Test: Filter products by "Has Nutrition Data"
- [ ] T144 [US6] Test: CSV upload with nutrition columns, verify normalization
- [ ] T145 [US6] Test: Verify all 5 acceptance scenarios from spec.md
- [ ] T146 [US6] Run pytest for US6: `pytest .archive/zintli/cookbook/tests/test_admin_nutrition.py -v`

**Checkpoint**: All 6 user stories should now be independently functional

**Checkpoint**: All 6 user stories should now be independently functional

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories, performance optimization, documentation

- [x] T147 [P] Create admin user guide documentation in `docs/admin-user-guide.md`
- [x] T148 [P] Document CSV format specifications (already in contracts/csv-formats.md, copy to docs/)
- [x] T149 [P] Create sample CSV files for download in admin interface
- [ ] T150 [P] Add admin dashboard widget showing recent CSV uploads
- [x] T151 [P] Implement daily cleanup management command in `.archive/zintli/cookbook/management/commands/cleanup_old_csv_logs.py`
- [ ] T152 [P] Add cleanup cron job to delete CSVUploadLog records older than 24 hours
- [x] T153 [P] Performance optimization: Add database indexes per data-model.md
- [ ] T154 [P] Performance test: Benchmark 10,000 row CSV import (target: <5 minutes)
- [x] T155 [P] Security review: Verify CSRF protection on all forms
- [x] T156 [P] Security review: Verify file upload size limits (10MB max)
- [x] T157 [P] Security review: Verify password reset token expiry (3 days default)
- [x] T158 [P] Add audit logging for all admin actions (using Django's LogEntry)
- [x] T159 [P] Code cleanup: Remove any commented-out code
- [x] T160 [P] Code cleanup: Add docstrings to all new classes and methods
- [ ] T161 Run full test suite: `pytest .archive/zintli/cookbook/tests/test_admin_*.py -v --cov`
- [ ] T162 Verify all 10 success criteria from spec.md (SC-001 to SC-010)
- [ ] T163 Run quickstart.md validation steps
- [ ] T164 Final integration test: Complete onboarding workflow (create org, add 3 users, upload 100 products) in <10 minutes

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phases 3-8)**: All depend on Foundational phase completion
  - US1 (Organization Management): Can start after Foundational - No dependencies on other stories
  - US2 (User Management): Can start after Foundational - Uses organizations from US1 but testable with seed data
  - US3 (Permission Management): Can start after Foundational - Independent of US1/US2
  - US4 (CSV Upload): Can start after Foundational - Independent of US1/US2/US3 (can create test org)
  - US5 (Bulk Forms): Can start after Foundational - Independent of all other stories
  - US6 (Nutritional Values): Can start after Foundational - Independent of all other stories
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

All user stories are **independently testable**:
- Each can create test data as needed (organizations, users, products)
- No user story implementation blocks another
- Stories can be implemented in parallel by different developers
- Stories can be deployed incrementally (MVP = just US1, then add US2, etc.)

### Within Each User Story

1. Tests MUST be written FIRST (T013-T019 for US1, etc.)
2. Run tests to verify they FAIL before implementation
3. Models before services
4. Services before admin registration
5. Admin registration before admin customization
6. Core implementation before edge cases
7. Integration testing after all tasks complete
8. Story checkpoint validation before moving to next priority

### Parallel Opportunities

**Within Setup Phase**:
- All Phase 1 tasks are sequential (dependencies on previous task)

**Within Foundational Phase**:
- T008, T009, T010, T011, T012 can all run in parallel (different files)

**Across User Stories**:
- Once Foundational completes, ALL 6 user stories can start in parallel
- Different developers can work on US1, US2, US3, US4, US5, US6 simultaneously

**Within Each User Story**:
- All test tasks marked [P] can run in parallel (T013-T019 for US1, etc.)
- Model tasks marked [P] can run in parallel
- Independent implementation files marked [P] can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task T014: "Write test: admin can access organization list view"
Task T015: "Write test: admin can create organization with name and description"
Task T016: "Write test: admin can edit organization name"
Task T017: "Write test: admin can mark organization inactive"
Task T018: "Write test: organization deletion shows confirmation for cascading effects"
Task T019: "Write test: organization list shows user count column"

# After tests fail, implement (some tasks sequential due to same file):
Task T020: "Create OrganizationAdmin class"
Task T021: "Add user_count() method"
Task T022: "Add get_queryset() with prefetch_related"
Task T023: "Register Organization model"
```

## Parallel Example: Foundational Phase

```bash
# These can all run simultaneously (different files):
Task T008: "Create admin_resources.py for import-export Resources"
Task T009: "Create admin_forms.py for bulk entry formsets"
Task T010: "Create admin_actions.py for custom admin actions"
Task T011: "Create password reset email template"
Task T012: "Implement send_password_reset_email() function"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T004)
2. Complete Phase 2: Foundational (T005-T012) - CRITICAL, blocks all stories
3. Complete Phase 3: User Story 1 (T013-T027)
4. **STOP and VALIDATE**: Test US1 independently
5. Deploy/demo if ready - Platform administrators can now manage organizations

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP - Organization Management!)
3. Add User Story 2 → Test independently → Deploy/Demo (User Creation with Password Reset!)
4. Add User Story 3 → Test independently → Deploy/Demo (Role-Based Permissions!)
5. Add User Story 4 → Test independently → Deploy/Demo (CSV Bulk Import with Rollback!)
6. Add User Story 5 → Test independently → Deploy/Demo (Bulk Forms!)
7. Add User Story 6 → Test independently → Deploy/Demo (Nutritional Data Management!)
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (T001-T012)
2. Once Foundational is done (after T012 checkpoint):
   - **Developer A**: User Story 1 (T013-T027) - Organization Management
   - **Developer B**: User Story 2 (T028-T046) - User Management  
   - **Developer C**: User Story 3 (T047-T065) - Permission Management
   - **Developer D**: User Story 4 (T066-T099) - CSV Upload
   - **Developer E**: User Story 5 (T100-T123) - Bulk Forms
   - **Developer F**: User Story 6 (T124-T146) - Nutritional Values
3. Stories complete and integrate independently
4. Team reconvenes for Polish phase (T147-T164)

### Recommended Sequence (Single Developer)

**Week 1**: Setup + Foundational + US1
- Day 1-2: T001-T012 (Setup and Foundational)
- Day 3-4: T013-T027 (US1 - Organization Management)
- Day 5: Test and validate US1

**Week 2**: US2 + US3
- Day 1-3: T028-T046 (US2 - User Management with Password Reset)
- Day 4-5: T047-T065 (US3 - Permission Management)

**Week 3**: US4 (CSV Upload - most complex)
- Day 1-5: T066-T099 (US4 - CSV Upload with Rollback)

**Week 4**: US5 + US6 + Polish
- Day 1-2: T100-T123 (US5 - Bulk Forms)
- Day 3: T124-T146 (US6 - Nutritional Values)
- Day 4-5: T147-T164 (Polish & Integration Testing)

---

## Success Metrics Validation

After completion, verify all success criteria from spec.md:

- **SC-001**: Organization creation <30 seconds (test with stopwatch in admin)
- **SC-002**: User creation <1 minute (test with stopwatch in admin)
- **SC-003**: CSV 500 products <2 minutes (benchmark test in T096)
- **SC-004**: CSV success rate 95% for properly formatted files (test with sample CSVs)
- **SC-005**: Role definition <2 minutes for 10 permissions (test in admin)
- **SC-006**: Bulk form 10 products 5x faster than individual (compare timings)
- **SC-007**: 100% feature completeness (all 6 user stories implemented)
- **SC-008**: CSV error clarity (one retry to fix and re-upload)
- **SC-009**: Zero data loss (rollback tests, transaction tests)
- **SC-010**: Complete onboarding workflow <10 minutes (T164 integration test)

---

## Notes

- **[P] tasks** = different files, no dependencies, can run in parallel
- **[Story] label** maps task to specific user story for traceability
- Each user story is independently completable and testable
- Tests written first, verified to fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- CSV upload (US4) is most complex - allocate sufficient time
- Nutritional normalization (US6) requires understanding UnitConversion model
- Password reset workflow (US2) requires email configuration testing
- Rollback feature (US4) requires careful snapshot/restore logic

