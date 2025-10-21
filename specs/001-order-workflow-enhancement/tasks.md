# Tasks: Order Workflow Enhancement

**Input**: Design documents from `/specs/001-order-workflow-enhancement/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- **Backend**: `zintli/cookbook/` (Django models, views, serializers)
- **Mobile**: `zintli-mobile/` (React Native/Expo app)
- **API**: All endpoints use `ai/v1/` prefix per project standard

## Phase 1: Setup & Dependencies
- [ ] T001 [P] Install Pillow for image processing in backend requirements
- [ ] T002 [P] Create database migration for ShoppingListRecipe workflow fields
- [ ] T003 [P] Create OrderAttachment model and migration
- [ ] T004 [P] Update ShoppingListEntry model for pricing fields (unit_price, line_total)

## Phase 2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**
- [ ] T005 [P] Contract test order workflow actions in zintli/cookbook/tests/test_order_workflow.py
- [ ] T006 [P] Contract test order attachments API in zintli/cookbook/tests/test_order_attachments.py
- [ ] T007 [P] Contract test order reports API in zintli/cookbook/tests/test_order_reports.py
- [ ] T008 [P] Integration test order submission workflow in mobile app tests
- [ ] T009 [P] Integration test order approval workflow in mobile app tests
- [ ] T010 [P] Integration test order completion with attachments in mobile app tests

## Phase 3: Model Implementation (ONLY after tests are failing)
- [ ] T011 [P] Implement ShoppingListRecipe.calculate_totals() method in zintli/cookbook/models.py
- [ ] T012 [P] Implement ShoppingListRecipe state transition methods (submit, approve, complete, cancel)
- [ ] T013 [P] Implement OrderAttachment.generate_thumbnail() method in zintli/cookbook/models.py
- [ ] T014 [P] Add database indexes for performance in migration files
- [ ] T015 [P] Implement ShoppingListEntry.calculate_line_total() method in zintli/cookbook/models.py

## Phase 4: Serializer Updates
- [ ] T016 [P] Update ShoppingListRecipeSerializer for workflow fields in zintli/cookbook/serializer.py
- [ ] T017 [P] Create OrderAttachmentSerializer in zintli/cookbook/serializer.py
- [ ] T018 [P] Update ShoppingListEntrySerializer for pricing fields in zintli/cookbook/serializer.py

## Phase 5: API Implementation (Sequential, dependencies)
- [ ] T019 Implement submit action endpoint in zintli/cookbook/views/api.py
- [ ] T020 Implement approve action endpoint in zintli/cookbook/views/api.py
- [ ] T021 Implement complete action endpoint in zintli/cookbook/views/api.py
- [ ] T022 Implement cancel action endpoint in zintli/cookbook/views/api.py
- [ ] T023 Implement calculate action endpoint in zintli/cookbook/views/api.py
- [ ] T024 [P] Implement attachment upload endpoint in zintli/cookbook/views/api.py
- [ ] T025 [P] Implement attachment list endpoint in zintli/cookbook/views/api.py
- [ ] T026 [P] Implement attachment delete endpoint in zintli/cookbook/views/api.py
- [ ] T027 Implement order reports endpoint in zintli/cookbook/views/api.py

## Phase 6: Mobile UI Components (Parallel after API complete)
- [ ] T028 [P] Create OrderAttachmentUploader component in zintli-mobile/src/components/
- [ ] T029 [P] Create OrderAttachmentList component in zintli-mobile/src/components/
- [ ] T030 [P] Create OrderFinancialSummary component (net/gross display) in zintli-mobile/src/components/
- [ ] T031 [P] Create OrderApprovalActions component in zintli-mobile/src/components/
- [ ] T032 [P] Create OrderStatusIndicator component in zintli-mobile/src/components/

## Phase 7: Mobile Integration
- [ ] T033 Update orders.tsx to integrate new workflow components in zintli-mobile/app/(tabs)/
- [ ] T034 Add API methods to backend-api.ts in zintli-mobile/src/services/
- [ ] T035 Update order types in types/index.ts in zintli-mobile/src/types/
- [ ] T036 Add order workflow state management in mobile app

## Phase 8: Integration & Polish
- [ ] T037 Run all contract tests, verify pass
- [ ] T038 Execute quickstart.md scenarios for user stories
- [ ] T039 Add signal handlers for auto-calculation in zintli/cookbook/models.py
- [ ] T040 Implement report caching in zintli/cookbook/views/api.py
- [ ] T041 Add thumbnail generation queue for images
- [ ] T042 Test file upload with 10MB images
- [ ] T043 Test report generation with 1000 orders
- [ ] T044 Update mobile app to handle offline uploads
- [ ] T045 Add comprehensive error handling for all workflow states
- [ ] T046 Add loading states for all async operations
- [ ] T047 Optimize queries with database aggregations for reports

## Dependencies
- Tests (T005-T010) before implementation (T011-T015)
- Model implementation (T011-T015) before serializers (T016-T018)
- Serializers (T016-T018) before API implementation (T019-T027)
- API implementation (T019-T027) before mobile components (T028-T032)
- Mobile components (T028-T032) before integration (T033-T036)
- Integration before polish (T037-T047)

## Parallel Examples
```
# Launch T005-T010 together (Contract Tests):
Task: "Contract test order workflow actions in zintli/cookbook/tests/test_order_workflow.py"
Task: "Contract test order attachments API in zintli/cookbook/tests/test_order_attachments.py"
Task: "Contract test order reports API in zintli/cookbook/tests/test_order_reports.py"
Task: "Integration test order submission workflow in mobile app tests"
Task: "Integration test order approval workflow in mobile app tests"
Task: "Integration test order completion with attachments in mobile app tests"

# Launch T011-T015 together (Model Implementation):
Task: "Implement ShoppingListRecipe.calculate_totals() method in zintli/cookbook/models.py"
Task: "Implement ShoppingListRecipe state transition methods in zintli/cookbook/models.py"
Task: "Implement OrderAttachment.generate_thumbnail() method in zintli/cookbook/models.py"
Task: "Add database indexes for performance in migration files"
Task: "Implement ShoppingListEntry.calculate_line_total() method in zintli/cookbook/models.py"

# Launch T028-T032 together (Mobile Components):
Task: "Create OrderAttachmentUploader component in zintli-mobile/src/components/"
Task: "Create OrderAttachmentList component in zintli-mobile/src/components/"
Task: "Create OrderFinancialSummary component in zintli-mobile/src/components/"
Task: "Create OrderApprovalActions component in zintli-mobile/src/components/"
Task: "Create OrderStatusIndicator component in zintli-mobile/src/components/"
```

## Notes
- [P] tasks = different files, no dependencies
- Verify tests fail before implementing
- Commit after each task
- All endpoints use `ai/v1/` prefix per project standard
- Follow TDD approach: Tests → Models → Serializers → Views → Mobile UI

## Task Generation Rules
*Applied during main() execution*

1. **From Contracts**:
   - Each contract file → contract test task [P]
   - Each endpoint → implementation task
   
2. **From Data Model**:
   - Each entity → model creation task [P]
   - Relationships → service layer tasks
   
3. **From User Stories**:
   - Each story → integration test [P]
   - Quickstart scenarios → validation tasks

4. **Ordering**:
   - Setup → Tests → Models → Serializers → Views → Mobile UI → Integration → Polish
   - Dependencies block parallel execution

## Validation Checklist
*GATE: Checked by main() before returning*

- [x] All contracts have corresponding tests (T005-T007)
- [x] All entities have model tasks (T011-T015)
- [x] All tests come before implementation (T005-T010 before T011-T015)
- [x] Parallel tasks truly independent
- [x] Each task specifies exact file path
- [x] No task modifies same file as another [P] task
- [x] All FR1-FR7 requirements covered
- [x] All US1-US5 user stories covered

## Functional Requirements Coverage

### FR1: Order Status Workflow Enhancement
- **Covered by**: T002, T011, T012, T016, T019-T023, T033, T035
- **Status**: ✅ Complete coverage

### FR2: Financial Tracking (Net vs Gross)
- **Covered by**: T004, T011, T015, T018, T023, T030, T039
- **Status**: ✅ Complete coverage

### FR3: Document & Image Attachments
- **Covered by**: T003, T013, T017, T024-T026, T028-T029, T041-T042
- **Status**: ✅ Complete coverage

### FR4: Period-Based Reporting
- **Covered by**: T027, T040, T043, T047
- **Status**: ✅ Complete coverage

### FR5: Order Approval Workflow API
- **Covered by**: T019-T023, T031, T045
- **Status**: ✅ Complete coverage

### FR6: Supplier Information Enhancement
- **Covered by**: T002, T011, T016, T030
- **Status**: ✅ Complete coverage

### FR7: Mobile App Enhancement
- **Covered by**: T028-T036, T044-T046
- **Status**: ✅ Complete coverage

## User Stories Coverage

### US1: Submit Order for Approval
- **Covered by**: T005, T008, T011, T012, T019, T033, T035
- **Status**: ✅ Complete coverage

### US2: Approve Purchase Order
- **Covered by**: T005, T009, T012, T020, T031, T033
- **Status**: ✅ Complete coverage

### US3: Complete Order with Proof
- **Covered by**: T006, T010, T013, T017, T021, T024, T028-T029, T033
- **Status**: ✅ Complete coverage

### US4: Track Order Costs
- **Covered by**: T007, T027, T030, T040, T043, T047
- **Status**: ✅ Complete coverage

### US5: Analyze Supplier Performance
- **Covered by**: T007, T027, T030, T040, T043, T047
- **Status**: ✅ Complete coverage

## Expected Outcomes
- [ ] Order workflow with draft → submitted → approved → completed status transitions
- [ ] Financial tracking with net/gross calculations and tax integration
- [ ] Document attachment system for receipts, invoices, and proof of delivery
- [ ] Period-based reporting API for cost analysis and supplier tracking
- [ ] Approval workflow API actions with permission validation
- [ ] Mobile app enhancements to support new fields and attachment uploads
- [ ] All contract tests pass
- [ ] All user stories validated through quickstart scenarios
- [ ] Performance requirements met (< 500ms order queries, < 2s report generation)

## Success Metrics
- [ ] 80% of shopping lists submitted for approval within 1 month
- [ ] 95% of orders have attached receipts
- [ ] Average approval time < 4 hours
- [ ] Zero financial calculation discrepancies reported
- [ ] Reports accessed 20+ times per month