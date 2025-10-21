# Order Workflow Enhancement - Planning Complete

**Feature ID**: 001-order-workflow-enhancement  
**Branch**: `001-order-workflow-enhancement`  
**Status**: ✅ READY FOR IMPLEMENTATION  
**Date**: 2025-10-15

---

## Quick Start

This feature enhances the order management system with complete workflow from shopping list creation through approval, fulfillment, and financial reporting.

### For Developers

**Start Here**: [tasks.md](./tasks.md) - Complete task list (36 tasks, ~12-15 days)

**Key Documents**:
1. [spec.md](./spec.md) - Feature requirements and user stories
2. [plan.md](./plan.md) - Implementation strategy
3. [tasks.md](./tasks.md) - Developer task breakdown
4. [quickstart.md](./quickstart.md) - Integration test scenarios

### For Product/QA

**Test Scenarios**: [quickstart.md](./quickstart.md) - 5 user stories + 4 edge cases

**API Contracts**: [contracts/](./contracts/) - OpenAPI specifications

---

## What This Feature Delivers

### Core Capabilities

1. **Order Workflow** (Draft → Submitted → Approved → Completed)
   - Submit orders for approval
   - Manager approval required
   - Status tracking with timestamps
   - Cancel/reopen capabilities

2. **Financial Tracking**
   - Net vs Gross calculations
   - Tax integration with existing TaxRegion/TaxRate
   - Currency support (default EUR)
   - Accurate to 2 decimal places

3. **Document Management**
   - Upload receipts, invoices, delivery notes
   - Camera and gallery integration (mobile)
   - Automatic thumbnail generation
   - Secure authenticated downloads

4. **Reporting & Analytics**
   - Period-based order reports
   - Supplier performance analysis
   - Cost breakdowns (gross/tax/net)
   - Export to CSV

5. **Supplier Management**
   - Supplier contact information
   - Expected vs actual delivery dates
   - Performance tracking

---

## Documentation Structure

```
specs/001-order-workflow-enhancement/
├── README.md                           # This file
├── spec.md                             # Feature specification (533 lines)
├── plan.md                             # Implementation plan (569 lines)
├── research.md                         # Technical research (708 lines)
├── data-model.md                       # Entity definitions (616 lines)
├── quickstart.md                       # Test scenarios (498 lines)
├── tasks.md                            # Developer tasks (984 lines)
├── ANALYSIS-REPORT.md                  # Quality analysis (528 lines)
└── contracts/
    ├── shopping-list-workflow.yaml     # Order workflow API (246 lines)
    ├── order-attachments.yaml          # Attachments API (357 lines)
    └── order-reports.yaml              # Reporting API (408 lines)
```

**Total Documentation**: ~4,919 lines

---

## Implementation Roadmap

### Phase 0: Setup (2 days)
- T001-T004: Database migrations, model setup

### Phase 1: Tests (2 days)
- T005-T008: Write contract tests (TDD approach)

### Phase 2: Backend Core (3 days)
- T009-T021: Implement models, calculations, API endpoints

### Phase 3: Mobile UI (3 days)
- T022-T028: Build React Native components and screens

### Phase 4: Integration (2 days)
- T029-T036: Testing, optimization, offline sync

**Total Timeline**: 12-15 developer days

---

## Key Features by Role

### For Kitchen Managers
- Create shopping lists
- Submit for approval
- View approval status
- Complete orders with receipt photos

### For General Managers
- View submitted orders
- Approve/reject with reasons
- See financial breakdowns
- Track spending by period

### For Financial Controllers
- Generate cost reports
- Analyze by supplier
- Export to CSV for accounting
- Track net vs gross spending

### For Procurement Managers
- Supplier performance reports
- Delivery punctuality tracking
- Cost analysis by supplier
- Top items by cost/quantity

---

## Technical Highlights

### Backend (Django/Python)
- Extends existing `ShoppingListRecipe` model
- New `OrderAttachment` model for file management
- State machine pattern for workflow
- PostgreSQL with strategic indexes
- Redis caching for reports (5 min TTL)
- Pillow for thumbnail generation

### Mobile (React Native/Expo)
- New components for financial display
- expo-image-picker integration
- Offline upload queue with retry
- TypeScript type safety
- Optimistic UI updates

### API Design
- RESTful endpoints with `/ai/v1/` prefix
- OpenAPI 3.0 specifications
- JWT authentication
- Multipart form-data for uploads
- CSV export support

---

## Quality Assurance

### Test Coverage
- ✅ 100% requirements coverage (7/7)
- ✅ 100% user story coverage (5/5)
- ✅ 100% API contract coverage (15/15)
- ✅ TDD workflow enforced
- ✅ 4 edge case scenarios

### Performance Targets
- Order list queries: < 500ms for 1000 orders
- Report generation: < 2s for 90-day period
- File uploads: < 10s on 4G connection
- Thumbnail generation: < 1s per image

### Security Measures
- Authentication required on all endpoints
- Organization isolation enforced
- Permission-based approvals (manager/admin)
- File type and size validation
- No direct file URL access

---

## Database Changes

### New Tables
- `cookbook_orderattachment` - File attachments

### Extended Tables
- `cookbook_shoppinglistrecipe` - Added 17 fields:
  - Workflow: status, submitted_at, approved_at, approved_by, etc.
  - Financial: subtotal, tax_amount, total, tax_region, currency
  - Supplier: supplier_name, supplier_contact, supplier_reference
  - Delivery: expected_delivery_date, actual_delivery_date

### New Indexes
- status, submitted_at, approved_at, completed_at
- Composite: (space, status), (space, submitted_at)
- Attachment: (order, uploaded_at)

### Migrations
- Migration 1: Extend ShoppingListRecipe (T001)
- Migration 2: Create OrderAttachment (T002)
- Migration 3: Add indexes (T012)

---

## API Endpoints Summary

### Workflow Actions
```
POST /ai/v1/shopping-list-recipe/{id}/submit/
POST /ai/v1/shopping-list-recipe/{id}/approve/
POST /ai/v1/shopping-list-recipe/{id}/complete/
POST /ai/v1/shopping-list-recipe/{id}/cancel/
POST /ai/v1/shopping-list-recipe/{id}/calculate/
```

### Attachments
```
POST   /ai/v1/shopping-list-recipe/{id}/attachments/
GET    /ai/v1/shopping-list-recipe/{id}/attachments/
GET    /ai/v1/order-attachments/{id}/
DELETE /ai/v1/order-attachments/{id}/
GET    /ai/v1/order-attachments/{id}/download/
GET    /ai/v1/order-attachments/{id}/thumbnail/
```

### Reporting
```
GET /ai/v1/reports/orders/
GET /ai/v1/reports/orders/summary/
GET /ai/v1/reports/orders/supplier-performance/
GET /ai/v1/reports/orders/trends/
```

---

## Dependencies

### Backend
- Django 3.0+ (existing)
- Django REST Framework (existing)
- Pillow >= 10.0.0 (for thumbnails)
- PostgreSQL 12+ (existing)
- Redis (for caching)

### Mobile
- React Native / Expo (existing)
- expo-image-picker (new)
- expo-file-system (new)
- TypeScript (existing)

---

## Success Metrics

### Adoption Targets (1 Month)
- 80% of shopping lists submitted for approval
- 95% of orders have attached receipts
- Average approval time < 4 hours

### Quality Targets
- Zero financial calculation discrepancies
- Reports accessed 20+ times per month
- User satisfaction score > 4/5

---

## Future Enhancements (Phase 2)

Deferred to post-MVP based on user feedback:

1. **Multi-level Approval Workflows**
   - Route orders based on value thresholds
   - Multiple approver chains

2. **Email Notifications**
   - Status change notifications
   - Approval reminders

3. **Cloud Storage Migration**
   - Move files to S3
   - CDN integration

4. **OCR for Receipts**
   - Automatic data extraction
   - Pre-fill order details

5. **Budget Management**
   - Budget limits per site
   - Overspend warnings

6. **Advanced Analytics**
   - Predictive ordering
   - Seasonal trend analysis

---

## Getting Started

### For Developers

1. **Review Planning Docs**
   ```bash
   cd /var/www/vhosts/zintli.app/httpdocs/specs/001-order-workflow-enhancement
   cat spec.md          # Understand requirements
   cat plan.md          # Review architecture
   cat tasks.md         # See task breakdown
   ```

2. **Start Implementation**
   ```bash
   # Already on feature branch: 001-order-workflow-enhancement
   
   # Start with T001: Database migration
   cd /var/www/vhosts/zintli.app/httpdocs/zintli
   docker exec zintli_backend python manage.py makemigrations cookbook --name order_workflow_fields
   ```

3. **Follow TDD Approach**
   - Write tests first (Phase 1: T005-T008)
   - Implement to pass tests (Phase 2-3)
   - Refactor for quality

### For QA/Testers

1. **Review Test Scenarios**
   ```bash
   cat quickstart.md    # Integration test scenarios
   ```

2. **Set Up Test Environment**
   - Use test accounts (manager@zintli.app, staff@zintli.app)
   - Test data creation scripts in quickstart.md

3. **Execute Scenarios**
   - S1: Submit Order
   - S2: Approve Order
   - S3: Complete with Attachment
   - S4: Generate Reports
   - S5: Supplier Performance

---

## Support & Questions

**Feature Owner**: Product Owner (Sarah)  
**Branch**: `001-order-workflow-enhancement`  
**Documentation**: This directory  
**Status Updates**: See plan.md Progress Tracking section

---

## Approval Status

✅ **APPROVED FOR IMPLEMENTATION**

**Quality Gates**: All passed (see ANALYSIS-REPORT.md)
- Requirements coverage: 100%
- Test coverage: 100%
- API documentation: Complete
- Constitution compliance: 100%
- Security validation: Passed
- Performance targets: Defined

**Ready to Build**: YES  
**Estimated Effort**: 12-15 developer days  
**Risk Level**: LOW  
**Confidence**: HIGH

---

**Last Updated**: 2025-10-15  
**Version**: 1.0  
**Status**: Planning Complete, Ready for Implementation



