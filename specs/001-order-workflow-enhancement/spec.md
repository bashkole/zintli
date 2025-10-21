# Feature Specification: Order Workflow Enhancement

**Feature ID**: 001-order-workflow-enhancement  
**Created**: 2025-10-15  
**Status**: Planning  
**Priority**: High  
**Owner**: Product Owner (Sarah)

---

## Executive Summary

Enhance the order management system to provide a complete workflow from shopping list creation through order submission, approval, fulfillment, and financial reporting. This feature bridges the gap between the existing shopping list functionality and invoice system, adding approval workflows, document management, and comprehensive reporting capabilities.

---

## Business Context

### Problem Statement

The current system has:
1. **Disconnected workflows** - Shopping lists exist independently from orders and invoices
2. **Missing approval process** - No formal approval workflow for purchase orders
3. **Lack of financial tracking** - No net vs gross value calculations at order stage
4. **No proof of purchase** - Cannot attach receipts or delivery documents
5. **Limited reporting** - No period-based analysis or order analytics

### Business Value

**Cost Control & Compliance**:
- Approval workflow ensures budget oversight
- Document attachments provide audit trail
- Net/gross tracking enables accurate financial planning

**Operational Efficiency**:
- Seamless shopping list → order → invoice flow
- Period-based reporting for purchasing patterns
- Automated status tracking reduces manual follow-up

**Financial Accuracy**:
- Tax-aware order calculations
- Supplier cost tracking
- Budget vs actual reporting

---

## Functional Requirements

### FR1: Order Status Workflow Enhancement

**Priority**: Critical  
**Component**: Backend Models, API

**Description**: Extend `ShoppingListRecipe` model to support complete order workflow with timestamps and approval tracking.

**Acceptance Criteria**:
- ✓ Add `status` field with choices: draft, submitted, approved, completed, cancelled
- ✓ Add `submitted_at`, `approved_at`, `completed_at`, `cancelled_at` timestamp fields
- ✓ Add `approved_by` ForeignKey to User model
- ✓ Add `rejected_reason` TextField for cancelled orders
- ✓ Add database indexes on status and date fields
- ✓ Create Django migration for new fields
- ✓ Update serializers to include new fields
- ✓ Make `approved_by` read-only in API

**Dependencies**: None

---

### FR2: Financial Tracking (Net vs Gross)

**Priority**: Critical  
**Component**: Backend Models, Calculations

**Description**: Add financial fields to track order costs with tax calculations, supporting both net (with tax) and gross (without tax) views.

**Acceptance Criteria**:
- ✓ Add `subtotal` (DecimalField 12,2) - gross amount before tax
- ✓ Add `tax_amount` (DecimalField 12,2) - calculated tax
- ✓ Add `total` (DecimalField 12,2) - net amount including tax
- ✓ Add `tax_region` ForeignKey to TaxRegion model (nullable)
- ✓ Add `currency` CharField (default EUR)
- ✓ Create `calculate_totals()` method on model
- ✓ Automatically trigger calculation when entries change
- ✓ Link to existing TaxRate system
- ✓ Support tax-exempt orders

**Dependencies**: FR1

**Formula Reference**:
```
gross_amount = sum(quantity × unit_price) for all entries
tax_amount = gross_amount × (tax_rate_percentage / 100)
net_amount = gross_amount + tax_amount
```

---

### FR3: Document & Image Attachments

**Priority**: High  
**Component**: Backend Models, File Storage, API

**Description**: Enable attachment of documents (invoices, receipts, delivery notes) and images (proof of delivery, product photos) to orders.

**Acceptance Criteria**:
- ✓ Create `OrderAttachment` model with fields:
  - `order` ForeignKey to ShoppingListRecipe
  - `file` FileField with upload path
  - `attachment_type` (invoice, receipt, delivery_note, product_photo, other)
  - `description` TextField
  - `uploaded_by` ForeignKey to User
  - `uploaded_at` DateTimeField
  - `file_size` IntegerField (bytes)
  - `content_type` CharField (MIME type)
- ✓ Support image formats: JPG, PNG, WEBP (max 10MB)
- ✓ Support document formats: PDF (max 25MB)
- ✓ Store files in media/order_attachments/{order_id}/{filename}
- ✓ Create API endpoint: POST /api/shopping-list-recipe/{id}/attachments/
- ✓ Create API endpoint: GET /api/shopping-list-recipe/{id}/attachments/
- ✓ Create API endpoint: DELETE /api/order-attachments/{id}/
- ✓ Generate thumbnails for images
- ✓ Validate file types and sizes
- ✓ Return download URLs in API responses

**Dependencies**: FR1

**Security Considerations**:
- Files must be accessible only to users within same organization/site
- Implement permission checks on download endpoints
- Scan files for malware (future enhancement)

---

### FR4: Period-Based Reporting

**Priority**: High  
**Component**: Backend API, Reporting

**Description**: Provide period-based order analytics for cost tracking, supplier analysis, and budget monitoring.

**Acceptance Criteria**:
- ✓ Create API endpoint: GET /api/reports/orders/
- ✓ Support query parameters:
  - `period_start` (ISO date)
  - `period_end` (ISO date)
  - `status` (filter by order status)
  - `organization` (filter by organization)
  - `site` (filter by site)
  - `group_by` (day, week, month, quarter, year)
- ✓ Return aggregated data:
  - Order count by status
  - Total gross amount (subtotal)
  - Total tax amount
  - Total net amount (total)
  - Average order value
  - Orders by supplier
  - Top items by cost
  - Top items by quantity
- ✓ Support comparison to previous period
- ✓ Export formats: JSON, CSV (future: PDF)
- ✓ Cache report results (5 minutes)
- ✓ Optimize queries with database aggregations

**Dependencies**: FR2

**Example Response**:
```json
{
  "period": {"start": "2024-10-01", "end": "2024-10-31"},
  "summary": {
    "order_count": 45,
    "total_gross": "12450.00",
    "total_tax": "2365.50",
    "total_net": "14815.50",
    "average_order_value": "329.23"
  },
  "by_status": {
    "draft": 5,
    "submitted": 8,
    "approved": 12,
    "completed": 18,
    "cancelled": 2
  },
  "by_supplier": [
    {"supplier": "Supplier A", "order_count": 15, "total": "5000.00"},
    {"supplier": "Supplier B", "order_count": 12, "total": "3800.00"}
  ],
  "top_items": [
    {"food": "Tomatoes", "quantity": "150kg", "total_cost": "450.00"},
    {"food": "Flour", "quantity": "200kg", "total_cost": "380.00"}
  ]
}
```

---

### FR5: Order Approval Workflow API

**Priority**: Critical  
**Component**: Backend API, Business Logic

**Description**: Implement API actions for order state transitions with validation and permission checks.

**Acceptance Criteria**:
- ✓ Create action endpoint: POST /api/shopping-list-recipe/{id}/submit/
  - Validates order has items
  - Validates total > 0
  - Sets status=submitted, submitted_at=now()
  - Sends notification to approvers (future)
- ✓ Create action endpoint: POST /api/shopping-list-recipe/{id}/approve/
  - Requires manager/admin permission
  - Validates status=submitted
  - Sets status=approved, approved_at=now(), approved_by=current_user
  - Sends notification to submitter (future)
- ✓ Create action endpoint: POST /api/shopping-list-recipe/{id}/complete/
  - Validates status=approved
  - Allows attachment upload with completion
  - Sets status=completed, completed_at=now()
- ✓ Create action endpoint: POST /api/shopping-list-recipe/{id}/cancel/
  - Accepts `reason` parameter
  - Sets status=cancelled, cancelled_at=now(), rejected_reason=reason
  - Sends notification to submitter (future)
- ✓ All actions return updated order object
- ✓ Log state transitions in audit log
- ✓ Prevent invalid state transitions (e.g., draft → completed)

**Dependencies**: FR1

**State Transition Rules**:
```
draft → submitted (any user)
draft → cancelled (creator only)
submitted → approved (manager/admin only)
submitted → cancelled (manager/admin only)
approved → completed (any user)
approved → cancelled (manager/admin only)
cancelled → draft (manager/admin only - reopen)
```

---

### FR6: Supplier Information Enhancement

**Priority**: Medium  
**Component**: Backend Models

**Description**: Enhance supplier tracking on orders for better vendor management.

**Acceptance Criteria**:
- ✓ Add `supplier_name` CharField to ShoppingListRecipe
- ✓ Add `supplier_contact` CharField (phone/email)
- ✓ Add `supplier_reference` CharField (their PO number)
- ✓ Add `expected_delivery_date` DateField
- ✓ Add `actual_delivery_date` DateField
- ✓ Include in API serializer
- ✓ Add to reporting queries

**Dependencies**: FR1

---

### FR7: Mobile App Enhancement

**Priority**: High  
**Component**: Mobile Frontend (React Native)

**Description**: Update mobile orders screen to support new fields and attachment features.

**Acceptance Criteria**:
- ✓ Display net/gross values on order cards
- ✓ Show tax amount separately
- ✓ Add attachment upload button on completed orders
- ✓ Display attachment thumbnails
- ✓ Allow viewing/downloading attachments
- ✓ Show supplier information
- ✓ Show approval timestamps and approver name
- ✓ Add rejection reason display for cancelled orders
- ✓ Update status colors and icons
- ✓ Add filter by date range
- ✓ Update backend API service methods

**Dependencies**: FR1, FR2, FR3, FR5

---

## Non-Functional Requirements

### NFR1: Performance

- Order list queries must complete in < 500ms for 1000 orders
- Report generation must complete in < 2s for 90-day period
- File uploads must support concurrent uploads
- Thumbnail generation must be asynchronous

### NFR2: Scalability

- Support up to 10,000 orders per organization
- Support up to 50 attachments per order
- File storage must handle 100GB per organization

### NFR3: Security

- Order access restricted by organization/site
- Approval actions require appropriate permissions
- File downloads require authentication
- Attachment files not accessible via direct URL

### NFR4: Data Integrity

- Financial calculations must be accurate to 2 decimal places
- Status transitions must be atomic (database transactions)
- Timestamps must be immutable once set
- Soft delete attachments (don't orphan files)

### NFR5: Usability

- Mobile upload flow must work offline (queue uploads)
- Error messages must be clear and actionable
- Loading states for all async operations
- Optimistic UI updates where appropriate

---

## User Stories

### US1: Submit Order for Approval
**As a** Kitchen Manager  
**I want to** submit my shopping list for approval  
**So that** I can get authorization before purchasing

**Acceptance Criteria**:
- Can submit from Orders screen
- See confirmation dialog with order summary
- Receive confirmation message on success
- Order moves to "Submitted" status
- Timestamp is recorded

---

### US2: Approve Purchase Order
**As a** General Manager  
**I want to** review and approve submitted orders  
**So that** I can control purchasing and budgets

**Acceptance Criteria**:
- See list of submitted orders
- View order details including items and costs
- See net vs gross amounts clearly
- Approve with one tap
- See who submitted and when
- Add approval comments (future)

---

### US3: Complete Order with Proof
**As a** Kitchen Staff  
**I want to** mark order as complete and attach receipt  
**So that** we have proof of purchase for records

**Acceptance Criteria**:
- Mark order as completed
- Upload photo of receipt from camera or gallery
- Attach PDF invoice if available
- Add delivery notes
- See confirmation that upload succeeded
- View attachments later

---

### US4: Track Order Costs
**As a** Financial Controller  
**I want to** view order costs by period with tax breakdown  
**So that** I can analyze spending and reconcile accounts

**Acceptance Criteria**:
- Select date range (week, month, quarter, year)
- See total gross (before tax)
- See total tax amount
- See total net (with tax)
- Filter by site/organization
- Export to CSV for accounting software
- Compare to previous period

---

### US5: Analyze Supplier Performance
**As a** Procurement Manager  
**I want to** see order statistics by supplier  
**So that** I can optimize vendor relationships

**Acceptance Criteria**:
- View orders grouped by supplier
- See total spend per supplier
- See order count per supplier
- See average order value
- See delivery punctuality (actual vs expected dates)
- Filter by time period

---

## Edge Cases

### EC1: Partial Tax Exemption
**Scenario**: Some items in order are tax-exempt  
**Handling**: Calculate tax per item, sum only taxable items

### EC2: Status Regression
**Scenario**: User tries to move completed order back to draft  
**Handling**: Prevent via API validation, only allow cancel→draft reopen

### EC3: Attachment Upload Failure
**Scenario**: Network fails during file upload  
**Handling**: Queue upload, retry automatically, show pending state

### EC4: Missing Tax Region
**Scenario**: Order has no tax_region assigned  
**Handling**: Default to organization's tax region, allow 0% tax override

### EC5: Concurrent Approval
**Scenario**: Two managers try to approve same order simultaneously  
**Handling**: Use database transactions, first wins, second sees "already approved"

### EC6: Large Attachments
**Scenario**: User tries to upload 50MB file  
**Handling**: Client-side validation prevents upload, show error message

### EC7: Deleted Approver
**Scenario**: User who approved order is deleted from system  
**Handling**: Keep approved_by reference (SET_NULL), show "Deleted User"

### EC8: Period Report Timeout
**Scenario**: Report query for 3-year period times out  
**Handling**: Limit max period to 1 year, use database indexes, cache results

---

## Technical Constraints

1. **Database**: PostgreSQL 12+
2. **File Storage**: Local filesystem (media/ directory)
3. **API Framework**: Django REST Framework
4. **Mobile App**: React Native (Expo)
5. **Backend**: Django 3.0+
6. **Existing Models**: Must not break ShoppingListRecipe relationships

---

## Success Metrics

1. **Adoption**: 80% of shopping lists submitted for approval within 1 month
2. **Compliance**: 95% of orders have attached receipts
3. **Efficiency**: Average approval time < 4 hours
4. **Accuracy**: Zero financial calculation discrepancies reported
5. **Usage**: Reports accessed 20+ times per month

---

## Future Enhancements

1. **Phase 2**:
   - Multi-level approval workflows
   - Budget limits and warnings
   - Automatic supplier selection based on price
   - Email notifications for status changes
   
2. **Phase 3**:
   - Direct order → invoice conversion
   - Purchase order PDF generation
   - Supplier portal for order confirmation
   - OCR for receipt data extraction

3. **Phase 4**:
   - Predictive ordering based on historical data
   - Integration with accounting software (QuickBooks, Xero)
   - Mobile app offline mode with sync
   - Advanced analytics dashboard

---

## Glossary

- **Gross Amount**: Total cost before tax (subtotal)
- **Net Amount**: Total cost including tax (final amount)
- **Tax Region**: Geographic area with specific tax rates
- **Order**: A shopping list that has been formalized for purchasing
- **Attachment**: Document or image file linked to an order
- **Approval Workflow**: Process of reviewing and authorizing orders
- **Period**: Date range for reporting (day, week, month, quarter, year)

---

## References

- Existing Invoice System Documentation: `/docs/PHASE-5-COMPLETE.md`
- Orders Screen Implementation: `/docs/ORDERS-SCREEN-IMPLEMENTATION.md`
- Tax System Architecture: `/zintli/cookbook/models.py` (TaxRegion, TaxRate)
- Shopping List Models: `/zintli/cookbook/models.py` (ShoppingListRecipe, ShoppingListEntry)

---

## Clarifications

### Session 1: 2025-10-15 - Initial Requirements

**Q**: Should orders integrate directly with the existing Invoice system?  
**A**: Not in Phase 1. Focus on standalone order workflow. Invoice integration is Phase 3.

**Q**: What file formats for attachments?  
**A**: Images (JPG, PNG, WEBP up to 10MB), PDF documents (up to 25MB).

**Q**: Who can approve orders?  
**A**: Users with Manager or Admin role within the organization.

**Q**: Should we track order amendments after approval?  
**A**: Not in Phase 1. Approved orders are locked. Must cancel and resubmit.

**Q**: Reporting data retention?  
**A**: Keep all historical order data indefinitely for audit purposes.

---

**Document Version**: 1.0  
**Last Updated**: 2025-10-15  
**Status**: Ready for Planning



