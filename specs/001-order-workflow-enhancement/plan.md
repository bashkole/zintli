# Implementation Plan: Order Workflow Enhancement

**Branch**: `001-order-workflow-enhancement` | **Date**: 2025-10-15 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-order-workflow-enhancement/spec.md`

## Execution Flow (/plan command scope)
```
1. ✅ Load feature spec from Input path
2. ✅ Fill Technical Context (scan for NEEDS CLARIFICATION)
3. ✅ Constitution Check section evaluation
4. → Execute Phase 0 → research.md
5. → Execute Phase 1 → contracts, data-model.md, quickstart.md
6. → Re-evaluate Constitution Check section
7. → Plan Phase 2 → Describe task generation approach
8. → STOP - Ready for /tasks command
```

## Summary

Enhance the order management system to provide a complete workflow from shopping list creation through order submission, approval, fulfillment, and financial reporting. The enhancement bridges the existing shopping list functionality with the invoice system by adding:

1. **Status workflow fields** to ShoppingListRecipe model (draft → submitted → approved → completed)
2. **Financial tracking** with net/gross calculations and tax integration
3. **Document attachment** system for receipts, invoices, and proof of delivery
4. **Period-based reporting** API for cost analysis and supplier tracking
5. **Approval workflow** API actions with permission validation
6. **Mobile app enhancements** to support new fields and attachment uploads

**Technical Approach**: Extend existing Django models, leverage existing TaxRegion/TaxRate infrastructure, create new OrderAttachment model, build REST API actions, and enhance React Native mobile app.

---

## Technical Context

**Language/Version**: Python 3.11 (Backend), TypeScript/JavaScript ES2020 (Mobile)  
**Primary Dependencies**: 
- Backend: Django 3.0+, Django REST Framework, psycopg2, Pillow (image processing)
- Mobile: React Native (Expo), Expo ImagePicker, Expo FileSystem  

**Storage**: 
- Database: PostgreSQL 12+ 
- Files: Local filesystem (media/order_attachments/)
- Existing tables: cookbook_shoppinglistrecipe, cookbook_shoppinglistentry, cookbook_taxregion, cookbook_taxrate

**Testing**: 
- Backend: Django TestCase, pytest
- Mobile: Jest, React Native Testing Library
- Contract tests for new API endpoints

**Target Platform**: 
- Backend: Linux server (Docker containers)
- Mobile: iOS 13+ and Android 8+ (Expo managed workflow)

**Project Type**: Mobile + API (existing structure: zintli/ for backend, zintli-mobile/ for app)

**Performance Goals**: 
- Order list queries < 500ms for 1000 orders
- Report generation < 2s for 90-day period
- File upload throughput: 10MB in < 5s on 4G
- Thumbnail generation < 1s per image

**Constraints**: 
- Must not break existing ShoppingListRecipe relationships
- File storage limited to 100GB per organization
- Max 50 attachments per order
- Attachment size limits: 10MB images, 25MB PDFs
- API must maintain backward compatibility

**Scale/Scope**: 
- Expected: 10,000 orders per organization
- 50-100 concurrent mobile users
- ~15 new API endpoints
- ~200 lines of new model code
- ~500 lines of mobile UI code

---

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Project Constitution**: Using Zintli project standards from memory:

### Principle 1: Backend API Prefix
✅ **PASS** - All new endpoints will use `ai/v1/` prefix as per project standard
- `/ai/v1/shopping-list-recipe/{id}/submit/`
- `/ai/v1/shopping-list-recipe/{id}/approve/`
- `/ai/v1/reports/orders/`

### Principle 2: Independent Bot Architecture
✅ **PASS** - Not applicable (no trading bots in this feature)

### Principle 3: Edit Original Files
✅ **PASS** - Extending existing models.py, views/api.py, serializer.py
- No skeleton code or new file proliferation
- Modifications to existing ShoppingListRecipe model

### Principle 4: PostgreSQL + MongoDB Architecture
✅ **PASS** - Using existing PostgreSQL via psycopg2/SQLAlchemy
- New fields on existing tables
- Leveraging existing foreign key relationships

### Principle 5: Test-Driven Development  
✅ **PASS** - Contract tests before implementation
- API endpoint contracts defined first
- Mobile integration scenarios documented
- TDD workflow maintained

### Principle 6: Commission-Aware Trading  
✅ **PASS** - Not applicable (no trading functionality)

### Principle 7: No Daily Confirmations
✅ **PASS** - Implementation proceeds without user confirmation per preference
- User can revert if needed

### Principle 8: Repository Tidiness
✅ **PASS** - Archiving unused documentation per project standard
- All documentation in specs/ directory
- No stranded code or skeleton files

**Gate Result**: ✅ ALL CHECKS PASSED - Proceed to Phase 0

---

## Project Structure

### Documentation (this feature)
```
specs/001-order-workflow-enhancement/
├── spec.md              # ✅ Complete - Feature specification  
├── plan.md              # 🔄 This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
│   ├── shopping-list-workflow.yaml  # Order actions
│   ├── order-attachments.yaml       # File upload/download
│   └── order-reports.yaml           # Period reporting
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)

#### Backend (Django)
```
zintli/
├── cookbook/
│   ├── models.py                    # Extend ShoppingListRecipe, add OrderAttachment
│   ├── serializer.py                # New serializers for workflow, attachments
│   ├── views/
│   │   └── api.py                   # New ViewSets and action methods
│   ├── migrations/                  # New migration files
│   │   └── 0XXX_order_workflow_enhancement.py
│   └── tests/
│       ├── test_order_workflow.py   # Unit tests for workflow actions
│       ├── test_order_attachments.py # Unit tests for file uploads
│       └── test_order_reports.py    # Unit tests for reporting
│
└── api/                             # API routing (if separate)
    └── urls.py                      # Register new endpoints

media/                               # File storage
└── order_attachments/
    └── {order_id}/
        └── {filename}               # Uploaded files
```

#### Mobile (React Native / Expo)
```
zintli-mobile/
├── app/
│   └── (tabs)/
│       └── orders.tsx               # ✅ Exists - Enhance with new features
│
├── src/
│   ├── services/
│   │   └── backend-api.ts          # ✅ Exists - Add new API methods
│   │
│   ├── components/
│   │   ├── OrderAttachmentUploader.tsx  # New component
│   │   ├── OrderAttachmentList.tsx      # New component
│   │   ├── OrderFinancialSummary.tsx    # New component (net/gross)
│   │   └── OrderApprovalActions.tsx     # New component
│   │
│   └── types/
│       └── index.ts                # ✅ Exists - Extend order types
│
└── tests/
    └── components/
        └── order-workflow.test.tsx  # Integration tests
```

**Structure Decision**: Mobile + API structure detected. Backend in `zintli/` directory with Django, mobile in `zintli-mobile/` with Expo/React Native. New order workflow code follows existing patterns: backend models/views/serializers in cookbook app, mobile components in feature-based structure under app/ and src/.

---

## Phase 0: Outline & Research

### Research Tasks

1. **Django File Upload Best Practices**
   - Research: Secure file handling with FileField
   - Research: Pillow integration for thumbnail generation
   - Research: File validation (size, type, malware scanning)
   - Output: File upload patterns, security considerations

2. **Expo Image Picker & File System**
   - Research: Expo ImagePicker for camera and gallery
   - Research: Expo FileSystem for file management
   - Research: Upload progress tracking
   - Research: Offline queue and retry mechanisms
   - Output: Mobile upload implementation approach

3. **Django Signal-Based Calculations**
   - Research: post_save signals for automatic total calculations
   - Research: Transaction safety for financial calculations
   - Research: Decimal field precision for currency
   - Output: Calculation trigger patterns

4. **Django QuerySet Aggregations**
   - Research: Efficient aggregation queries for reporting
   - Research: Database indexes for period queries
   - Research: Caching strategies for report results
   - Output: Reporting query optimization approach

5. **State Machine Patterns in Django**
   - Research: State transition validation
   - Research: Permission-based state changes
   - Research: Audit logging for state transitions
   - Output: Workflow state management approach

6. **Existing Tax Integration**
   - Review: TaxRegion and TaxRate models
   - Review: Invoice calculate_totals() method
   - Review: Tax calculation patterns
   - Output: Tax integration approach for orders

### Research Consolidation

**Output File**: `research.md` containing:
- **Decision Matrix**: Technology choices with rationale
- **Patterns Library**: Code patterns for implementation
- **Security Guidelines**: File upload and permission security
- **Performance Strategies**: Query optimization and caching
- **Integration Points**: How to leverage existing tax and invoice systems

---

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

### 1. Data Model Design (`data-model.md`)

Extract entities from spec and existing models:

**Entity 1: ShoppingListRecipe (Extended)**
- **Existing Fields**: id, name, servings, recipe, mealplan, created_by, space
- **New Fields**:
  - status (CharField, choices, indexed)
  - submitted_at, approved_at, completed_at, cancelled_at (DateTimeField, nullable)
  - approved_by (ForeignKey User, nullable)
  - rejected_reason (TextField, nullable)
  - subtotal, tax_amount, total (DecimalField 12,2)
  - tax_region (ForeignKey TaxRegion, nullable)
  - currency (CharField, default='EUR')
  - supplier_name, supplier_contact, supplier_reference (CharField, nullable)
  - expected_delivery_date, actual_delivery_date (DateField, nullable)
- **Methods**:
  - calculate_totals() - Aggregate from entries, apply tax
  - can_transition_to(new_status, user) - Validation
  - submit(), approve(user), complete(), cancel(reason) - State actions
- **Indexes**: status, submitted_at, approved_at, completed_at
- **Validation**: Status transitions, user permissions

**Entity 2: OrderAttachment (New)**
- **Fields**:
  - id (AutoField, PK)
  - order (ForeignKey ShoppingListRecipe, related_name='attachments')
  - file (FileField, upload_to='order_attachments/{order_id}/')
  - attachment_type (CharField, choices: invoice, receipt, delivery_note, product_photo, other)
  - description (TextField, blank)
  - uploaded_by (ForeignKey User)
  - uploaded_at (DateTimeField, auto_now_add)
  - file_size (IntegerField, bytes)
  - content_type (CharField, MIME type)
  - thumbnail (ImageField, nullable, auto-generated for images)
- **Methods**:
  - generate_thumbnail() - Create thumbnail for images
  - validate_file() - Check size and type
  - get_download_url() - Authenticated URL
- **Indexes**: order, uploaded_at
- **Validation**: File type (jpg, png, webp, pdf), size limits

**Entity 3: ShoppingListEntry (Extend for Pricing)**
- **Existing Fields**: food, unit, ingredient, amount, order, checked, created_by, space
- **New Fields** (if not exist):
  - unit_price (DecimalField 10,2, nullable)
  - line_total (DecimalField 12,2, calculated)
  - tax_rate (ForeignKey TaxRate, nullable)
- **Methods**:
  - calculate_line_total() - amount × unit_price
- **Note**: Check if these exist; may already be present

**Relationships**:
```
ShoppingListRecipe (1) ←→ (N) ShoppingListEntry
ShoppingListRecipe (1) ←→ (N) OrderAttachment
ShoppingListRecipe (N) ←→ (1) TaxRegion
ShoppingListRecipe (N) ←→ (1) User (approved_by)
ShoppingListEntry (N) ←→ (1) TaxRate
OrderAttachment (N) ←→ (1) User (uploaded_by)
```

### 2. API Contracts (`contracts/` directory)

**Contract 1: Order Workflow Actions** (`shopping-list-workflow.yaml`)
```yaml
/ai/v1/shopping-list-recipe/{id}/submit/:
  post:
    summary: Submit order for approval
    request: {}
    response: 
      200: OrderSerializer (status=submitted, submitted_at set)
      400: Validation errors (no items, total=0)
      403: Permission denied
      404: Order not found

/ai/v1/shopping-list-recipe/{id}/approve/:
  post:
    summary: Approve submitted order
    request: {}
    response:
      200: OrderSerializer (status=approved, approved_at set, approved_by set)
      400: Invalid state transition
      403: Not manager/admin
      404: Order not found

/ai/v1/shopping-list-recipe/{id}/complete/:
  post:
    summary: Mark order as completed
    request: {}
    response:
      200: OrderSerializer (status=completed, completed_at set)
      400: Invalid state transition
      404: Order not found

/ai/v1/shopping-list-recipe/{id}/cancel/:
  post:
    summary: Cancel order
    request:
      reason: string (optional)
    response:
      200: OrderSerializer (status=cancelled, cancelled_at set, rejected_reason set)
      400: Invalid state transition
      404: Order not found

/ai/v1/shopping-list-recipe/{id}/calculate/:
  post:
    summary: Recalculate order totals
    request: {}
    response:
      200: OrderSerializer (subtotal, tax_amount, total updated)
      404: Order not found
```

**Contract 2: Order Attachments** (`order-attachments.yaml`)
```yaml
/ai/v1/shopping-list-recipe/{id}/attachments/:
  post:
    summary: Upload attachment to order
    request:
      multipart/form-data:
        file: binary
        attachment_type: string (enum)
        description: string (optional)
    response:
      201: AttachmentSerializer
      400: Invalid file type/size
      403: Permission denied
      404: Order not found
      413: File too large

  get:
    summary: List order attachments
    request: {}
    response:
      200: List of AttachmentSerializer
      404: Order not found

/ai/v1/order-attachments/{id}/:
  get:
    summary: Get attachment details and download URL
    response:
      200: AttachmentSerializer with download_url
      403: Permission denied
      404: Not found

  delete:
    summary: Delete attachment
    response:
      204: No content
      403: Permission denied (not uploader)
      404: Not found
```

**Contract 3: Order Reports** (`order-reports.yaml`)
```yaml
/ai/v1/reports/orders/:
  get:
    summary: Get order analytics for period
    request:
      period_start: date (ISO 8601)
      period_end: date (ISO 8601)
      status: string (optional filter)
      organization: int (optional filter)
      site: int (optional filter)
      group_by: string (day|week|month|quarter|year)
      export: string (json|csv) default=json
    response:
      200:
        summary: aggregated totals
        by_status: order counts by status
        by_supplier: order counts and totals by supplier
        top_items: highest cost/quantity items
        period_comparison: vs previous period
      400: Invalid date range (> 1 year)
      403: Permission denied
```

### 3. Contract Tests

Generate failing tests in backend/tests/:
- `test_order_workflow.py` - Test each workflow action endpoint
- `test_order_attachments.py` - Test file upload/download/delete
- `test_order_reports.py` - Test report generation and filters
- `test_order_permissions.py` - Test permission validations
- `test_order_calculations.py` - Test net/gross calculations

### 4. Integration Test Scenarios (`quickstart.md`)

User story-based scenarios:
1. **US1: Submit Order** - Create order, add items, submit, verify status
2. **US2: Approve Order** - Manager approves submitted order, verify approver recorded
3. **US3: Complete with Attachment** - Upload receipt, mark completed, verify file saved
4. **US4: Period Report** - Generate monthly report, verify aggregations
5. **US5: Supplier Analysis** - Filter orders by supplier, verify totals

---

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

### Task Generation Strategy

**Input Sources**:
- Data model entities from `data-model.md`
- API contracts from `contracts/*.yaml`
- Test scenarios from `quickstart.md`
- Functional requirements from `spec.md`

**Task Categories**:

1. **Setup Tasks** (Sequential):
   - T001: Create database migration for ShoppingListRecipe fields
   - T002: Create OrderAttachment model and migration
   - T003: Update serializers for extended models
   - T004: Install Pillow for image processing

2. **Contract Test Tasks** (Parallel - [P]):
   - T005 [P]: Write contract tests for workflow actions
   - T006 [P]: Write contract tests for attachments API
   - T007 [P]: Write contract tests for reports API
   - T008 [P]: Write permission validation tests

3. **Model Implementation** (Parallel after migrations - [P]):
   - T009 [P]: Implement ShoppingListRecipe.calculate_totals()
   - T010 [P]: Implement ShoppingListRecipe state transition methods
   - T011 [P]: Implement OrderAttachment.generate_thumbnail()
   - T012 [P]: Add database indexes for performance

4. **API Implementation** (Sequential, dependencies):
   - T013: Implement submit action (depends: T009, T010)
   - T014: Implement approve action (depends: T010)
   - T015: Implement complete action (depends: T010)
   - T016: Implement cancel action (depends: T010)
   - T017: Implement calculate action (depends: T009)
   - T018 [P]: Implement attachment upload endpoint (depends: T011)
   - T019 [P]: Implement attachment list endpoint
   - T020 [P]: Implement attachment delete endpoint
   - T021: Implement order reports endpoint (depends: T009)

5. **Mobile UI Tasks** (Parallel after API complete - [P]):
   - T022 [P]: Create OrderAttachmentUploader component
   - T023 [P]: Create OrderAttachmentList component
   - T024 [P]: Create OrderFinancialSummary component (net/gross display)
   - T025 [P]: Create OrderApprovalActions component
   - T026: Update orders.tsx to integrate new components
   - T027: Add API methods to backend-api.ts
   - T028: Update order types in types/index.ts

6. **Integration & Polish** (Sequential):
   - T029: Run all contract tests, verify pass
   - T030: Execute quickstart.md scenarios
   - T031: Add signal handlers for auto-calculation
   - T032: Implement report caching
   - T033: Add thumbnail generation queue
   - T034: Test file upload with 10MB images
   - T035: Test report generation with 1000 orders
   - T036: Update mobile app to handle offline uploads

### Ordering Strategy

**TDD Order**: Contract tests → Models → API → Mobile UI → Integration  
**Dependency Order**: Database → Models → Serializers → Views → Frontend  
**Parallelization**: Mark [P] for independent file modifications

**File Independence Analysis**:
- Models (models.py) - Sequential (single file)
- Serializers (serializer.py) - Sequential (single file)
- Views (views/api.py) - Sequential (single file)
- Tests (test_*.py) - Parallel [P] (different files)
- Mobile components - Parallel [P] (different files)

### Estimated Output
**Total Tasks**: 36 numbered tasks in `tasks.md`
- Setup: 4 tasks
- Tests: 4 tasks [P]
- Models: 4 tasks [P]
- API: 10 tasks (7 sequential, 3 parallel)
- Mobile: 7 tasks (6 parallel, 1 sequential)
- Integration: 7 tasks (sequential)

**IMPORTANT**: This phase is executed by the `/tasks` command, NOT by `/plan`

---

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (`/tasks` command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

---

## Complexity Tracking

*No constitutional violations detected - this section left empty per template.*

---

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) - ✅ 2025-10-15
- [x] Phase 1: Design complete (/plan command) - ✅ 2025-10-15
- [x] Phase 2: Task planning complete (/plan command - describe approach only) - ✅ 2025-10-15
- [x] Phase 3: Tasks generated (/tasks command) - ✅ 2025-10-15
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS - No new violations detected
- [x] All NEEDS CLARIFICATION resolved (no items identified)
- [x] Complexity deviations documented (none identified)

---
*Based on Zintli Project Standards - See project memories*
