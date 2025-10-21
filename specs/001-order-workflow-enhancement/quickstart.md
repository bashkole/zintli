# Quickstart Test Scenarios: Order Workflow Enhancement

**Feature**: 001-order-workflow-enhancement  
**Date**: 2025-10-15  
**Status**: Complete

---

## Overview

This document provides executable test scenarios for validating the order workflow enhancement feature. Each scenario corresponds to a user story from the specification and can be executed manually or automated for regression testing.

---

## Prerequisites

### Environment Setup
```bash
# Start backend services
cd /var/www/vhosts/zintli.app/httpdocs
docker-compose up -d

# Apply migrations
docker exec zintli_backend python manage.py migrate

# Create test data
docker exec zintli_backend python manage.py create_test_orders
```

### Test Users
```
Manager Account:
- Username: manager@zintli.app
- Password: TestManager123
- Role: Manager (can approve orders)

Staff Account:
- Username: staff@zintli.app
- Password: TestStaff123
- Role: Kitchen Staff (can submit orders)
```

### Test Data
```
Organization: Test Restaurant Group (ID: 1)
Site: Main Kitchen (ID: 1)
Tax Region: Germany 19% (ID: 1)
Supplier: Fresh Foods Ltd
```

---

## Scenario 1: Submit Order for Approval (US1)

**User Story**: As a Kitchen Manager, I want to submit my shopping list for approval so that I can get authorization before purchasing.

**Test ID**: S1  
**Priority**: Critical  
**Actor**: Kitchen Manager (staff account)

### Steps

#### 1.1 Create Shopping List
```bash
# API: Create new shopping list
POST /ai/v1/shopping-list-recipe/
Authorization: Bearer {staff_token}
Content-Type: application/json

{
  "name": "Weekly Produce Order",
  "space": 1,
  "supplier_name": "Fresh Foods Ltd",
  "supplier_contact": "orders@freshfoods.com",
  "tax_region": 1
}

# Expected Response: 201 Created
{
  "id": 42,
  "name": "Weekly Produce Order",
  "status": "draft",
  "subtotal": "0.00",
  "tax_amount": "0.00",
  "total": "0.00"
}
```

#### 1.2 Add Items to List
```bash
# API: Add shopping list entries
POST /ai/v1/shopping-list-entry/
{
  "shopping_list_recipe": 42,
  "food": 101,  # Tomatoes
  "amount": 50,
  "unit": 1,    # kg
  "unit_price": "3.00"
}

POST /ai/v1/shopping-list-entry/
{
  "shopping_list_recipe": 42,
  "food": 102,  # Flour
  "amount": 25,
  "unit": 1,    # kg
  "unit_price": "2.50"
}

# Expected: Automatic total calculation triggers
# Order subtotal: 50*3.00 + 25*2.50 = 212.50
# Order tax (19%): 212.50 * 0.19 = 40.38
# Order total: 212.50 + 40.38 = 252.88
```

#### 1.3 Verify Totals Calculated
```bash
# API: Get order details
GET /ai/v1/shopping-list-recipe/42/

# Expected Response:
{
  "id": 42,
  "status": "draft",
  "subtotal": "212.50",
  "tax_amount": "40.38",
  "total": "252.88",
  "entries": [
    {"food": "Tomatoes", "amount": "50kg", "unit_price": "3.00", "line_total": "150.00"},
    {"food": "Flour", "amount": "25kg", "unit_price": "2.50", "line_total": "62.50"}
  ]
}
```

#### 1.4 Submit Order
```bash
# API: Submit for approval
POST /ai/v1/shopping-list-recipe/42/submit/

# Expected Response: 200 OK
{
  "id": 42,
  "status": "submitted",
  "submitted_at": "2024-10-15T10:30:00Z",
  "subtotal": "212.50",
  "tax_amount": "40.38",
  "total": "252.88"
}
```

#### 1.5 Verify Mobile UI (Manual Test)
```
1. Open Zintli mobile app
2. Login as staff@zintli.app
3. Navigate to Orders tab
4. Verify order shows status "Submitted" with orange badge
5. Verify Submit button no longer appears
6. Verify order shows:
   - Gross: €212.50
   - Tax: €40.38
   - Net: €252.88
```

### Expected Results
✅ Order created successfully  
✅ Items added with prices  
✅ Totals calculated automatically (gross + tax = net)  
✅ Order submitted, status changed to "submitted"  
✅ Timestamp recorded  
✅ Mobile UI reflects status change

### Failure Cases
❌ Cannot submit order with no items → Error: "Cannot submit order with no items"  
❌ Cannot submit order with zero total → Error: "Cannot submit order with zero total"  
❌ Cannot submit already submitted order → Error: "Cannot transition from submitted to submitted"

---

## Scenario 2: Approve Purchase Order (US2)

**User Story**: As a General Manager, I want to review and approve submitted orders so that I can control purchasing and budgets.

**Test ID**: S2  
**Priority**: Critical  
**Actor**: General Manager (manager account)

### Steps

#### 2.1 View Submitted Orders
```bash
# API: List submitted orders
GET /ai/v1/shopping-list-recipe/?status=submitted&space=1
Authorization: Bearer {manager_token}

# Expected Response:
[
  {
    "id": 42,
    "name": "Weekly Produce Order",
    "status": "submitted",
    "submitted_at": "2024-10-15T10:30:00Z",
    "total": "252.88",
    "created_by": {"username": "staff"}
  }
]
```

#### 2.2 Review Order Details
```bash
# API: Get full order details
GET /ai/v1/shopping-list-recipe/42/

# Expected: See all details including:
# - Items with prices
# - Net vs gross breakdown
# - Supplier information
# - Submission timestamp
```

#### 2.3 Approve Order
```bash
# API: Approve order
POST /ai/v1/shopping-list-recipe/42/approve/
Authorization: Bearer {manager_token}

# Expected Response: 200 OK
{
  "id": 42,
  "status": "approved",
  "submitted_at": "2024-10-15T10:30:00Z",
  "approved_at": "2024-10-15T11:45:00Z",
  "approved_by": {
    "id": 5,
    "username": "manager",
    "first_name": "Jane",
    "last_name": "Manager"
  },
  "total": "252.88"
}
```

#### 2.4 Verify Approval Logged
```bash
# Check application logs
docker exec zintli_backend tail -f /var/log/django/order_workflow.log

# Expected Log Entry:
# [2024-10-15 11:45:00] INFO Order 42 transitioned to approved by manager
# extra: {"order_id": 42, "old_status": "submitted", "new_status": "approved", "user_id": 5}
```

#### 2.5 Verify Mobile UI (Manual Test)
```
1. Staff account sees order status changed to "Approved" with green badge
2. Order shows approver: "Approved by Jane Manager"
3. Approval timestamp displayed
4. Complete button now available
```

### Expected Results
✅ Manager can view submitted orders  
✅ Order details visible with financial breakdown  
✅ Approval succeeds, status → "approved"  
✅ Approver recorded (username and ID)  
✅ Approval timestamp recorded  
✅ State transition logged

### Failure Cases
❌ Staff user tries to approve → Error 403: "Only managers can approve orders"  
❌ Cannot approve draft order → Error 400: "Cannot transition from draft to approved"  
❌ Cannot approve already approved order → Error 400: "Cannot transition from approved to approved"

---

## Scenario 3: Complete Order with Attachment (US3)

**User Story**: As Kitchen Staff, I want to mark order as complete and attach receipt so that we have proof of purchase for records.

**Test ID**: S3  
**Priority**: High  
**Actor**: Kitchen Staff (staff account)

### Steps

#### 3.1 Upload Receipt Image
```bash
# API: Upload receipt photo
POST /ai/v1/shopping-list-recipe/42/attachments/
Authorization: Bearer {staff_token}
Content-Type: multipart/form-data

file: @receipt-fresh-foods.jpg (2.5MB, image/jpeg)
attachment_type: receipt
description: Receipt from Fresh Foods Ltd delivery

# Expected Response: 201 Created
{
  "id": 128,
  "order": {"id": 42, "name": "Weekly Produce Order"},
  "file": "/media/order_attachments/42/receipt-fresh-foods.jpg",
  "attachment_type": "receipt",
  "description": "Receipt from Fresh Foods Ltd delivery",
  "uploaded_by": {"username": "staff"},
  "uploaded_at": "2024-10-16T14:30:00Z",
  "file_size": 2621440,
  "content_type": "image/jpeg",
  "thumbnail": "/media/order_attachments/42/thumb_receipt-fresh-foods.jpg",
  "download_url": "/ai/v1/order-attachments/128/download/"
}
```

#### 3.2 Verify Thumbnail Generated
```bash
# API: Get thumbnail
GET /ai/v1/order-attachments/128/thumbnail/

# Expected: JPEG image, 300x300px, < 50KB
```

#### 3.3 Mark Order Complete
```bash
# API: Complete order
POST /ai/v1/shopping-list-recipe/42/complete/
Authorization: Bearer {staff_token}

# Expected Response: 200 OK
{
  "id": 42,
  "status": "completed",
  "completed_at": "2024-10-16T14:35:00Z",
  "attachments": [
    {
      "id": 128,
      "attachment_type": "receipt",
      "thumbnail": "/media/order_attachments/42/thumb_receipt-fresh-foods.jpg"
    }
  ]
}
```

#### 3.4 Download Attachment (Verify Access Control)
```bash
# API: Download as staff (should succeed)
GET /ai/v1/order-attachments/128/download/
Authorization: Bearer {staff_token}

# Expected: File download with headers
# Content-Type: image/jpeg
# Content-Disposition: attachment; filename="receipt-fresh-foods.jpg"

# API: Try to download as user from different organization (should fail)
GET /ai/v1/order-attachments/128/download/
Authorization: Bearer {other_org_token}

# Expected: 403 Forbidden
```

#### 3.5 Verify Mobile UI (Manual Test)
```
1. Open order detail in mobile app
2. See "Completed" status with blue badge
3. See receipt thumbnail in attachments section
4. Tap thumbnail to view full image
5. Option to download or share receipt
```

### Expected Results
✅ Receipt uploaded successfully  
✅ Thumbnail auto-generated (300x300 JPEG)  
✅ File stored at correct path (order_attachments/42/...)  
✅ Order marked as completed  
✅ Attachment visible in order details  
✅ Download requires authentication and permission  
✅ Mobile UI displays attachment

### Failure Cases
❌ Upload 15MB image → Error 400: "File too large. Max size: 10MB"  
❌ Upload .docx file → Error 400: "Unsupported file type: application/vnd.openxmlformats-officedocument.wordprocessingml.document"  
❌ Cannot complete draft order → Error 400: "Cannot transition from draft to completed"

---

## Scenario 4: Track Order Costs (US4)

**User Story**: As a Financial Controller, I want to view order costs by period with tax breakdown so that I can analyze spending and reconcile accounts.

**Test ID**: S4  
**Priority**: High  
**Actor**: Financial Controller (manager account)

### Steps

#### 4.1 Generate Monthly Report
```bash
# API: Get October 2024 report
GET /ai/v1/reports/orders/?period_start=2024-10-01&period_end=2024-11-01&organization=1
Authorization: Bearer {manager_token}

# Expected Response: 200 OK
{
  "period": {
    "start": "2024-10-01",
    "end": "2024-11-01",
    "days": 31
  },
  "summary": {
    "order_count": 45,
    "total_gross": "12450.00",
    "total_tax": "2365.50",
    "total_net": "14815.50",
    "average_order_value": "329.23"
  },
  "by_status": [
    {"status": "draft", "count": 5, "total": "850.00"},
    {"status": "submitted", "count": 8, "total": "2100.00"},
    {"status": "approved", "count": 12, "total": "4200.00"},
    {"status": "completed", "count": 18, "total": "7450.00"},
    {"status": "cancelled", "count": 2, "total": "215.50"}
  ]
}
```

#### 4.2 Filter by Status (Completed Only)
```bash
# API: Only completed orders
GET /ai/v1/reports/orders/?period_start=2024-10-01&period_end=2024-11-01&status=completed

# Expected: Only completed orders in results
{
  "summary": {
    "order_count": 18,
    "total_gross": "6260.50",
    "total_tax": "1189.50",
    "total_net": "7450.00"
  }
}
```

#### 4.3 Export to CSV
```bash
# API: Export as CSV
GET /ai/v1/reports/orders/?period_start=2024-10-01&period_end=2024-11-01&export=csv

# Expected: CSV file download
# Content-Type: text/csv
# Content-Disposition: attachment; filename="order-report-2024-10.csv"

# CSV Content:
# Status,Count,Gross,Tax,Net
# draft,5,850.00,161.50,1011.50
# submitted,8,2100.00,399.00,2499.00
# ...
```

#### 4.4 Compare to Previous Period
```bash
# API: With comparison
GET /ai/v1/reports/orders/?period_start=2024-10-01&period_end=2024-11-01&compare_previous=true

# Expected: Includes comparison data
{
  "summary": {...},
  "comparison": {
    "previous_period": {
      "start": "2024-09-01",
      "end": "2024-10-01",
      "order_count": 42,
      "total": "13800.00"
    },
    "change": {
      "order_count_pct": 7.14,
      "total_pct": 7.36
    }
  }
}
```

#### 4.5 Verify Report Performance
```bash
# API: Measure response time
time curl -w "@curl-format.txt" "https://api.zintli.app/ai/v1/reports/orders/?period_start=2024-01-01&period_end=2024-12-31"

# Expected: < 2 seconds for full year
# Cache-Control: private, max-age=300 (5 minutes)
```

### Expected Results
✅ Report generated successfully  
✅ Accurate gross/tax/net calculations  
✅ Status breakdown correct  
✅ CSV export works  
✅ Period comparison accurate  
✅ Performance < 2s for 1 year  
✅ Results cached for 5 minutes

### Failure Cases
❌ Period > 1 year → Error 400: "Maximum period range is 1 year"  
❌ Invalid dates → Error 400: "period_end must be after period_start"

---

## Scenario 5: Analyze Supplier Performance (US5)

**User Story**: As a Procurement Manager, I want to see order statistics by supplier so that I can optimize vendor relationships.

**Test ID**: S5  
**Priority**: Medium  
**Actor**: Procurement Manager (manager account)

### Steps

#### 5.1 Get Supplier Performance Report
```bash
# API: Supplier performance for Q4 2024
GET /ai/v1/reports/orders/supplier-performance/?period_start=2024-10-01&period_end=2024-12-31

# Expected Response:
[
  {
    "supplier_name": "Fresh Foods Ltd",
    "order_count": 15,
    "total_gross": "5000.00",
    "total_tax": "950.00",
    "total_net": "5950.00",
    "avg_order_value": "396.67",
    "on_time_deliveries": 13,
    "late_deliveries": 2,
    "punctuality_rate": 86.67,
    "top_items": [
      {"food": "Tomatoes", "quantity": "80kg", "total": "240.00"},
      {"food": "Lettuce", "quantity": "60kg", "total": "180.00"}
    ]
  },
  {
    "supplier_name": "Produce Distributors",
    "order_count": 12,
    "total_gross": "3800.00",
    "total_tax": "722.00",
    "total_net": "4522.00",
    "avg_order_value": "376.83",
    "on_time_deliveries": 11,
    "late_deliveries": 1,
    "punctuality_rate": 91.67
  }
]
```

#### 5.2 Filter by Specific Supplier
```bash
# API: Filter for Fresh Foods only
GET /ai/v1/reports/orders/supplier-performance/?period_start=2024-10-01&period_end=2024-12-31&supplier=Fresh+Foods+Ltd

# Expected: Only Fresh Foods data
```

#### 5.3 Get Top Items Report
```bash
# API: Overall top items
GET /ai/v1/reports/orders/?period_start=2024-10-01&period_end=2024-11-01&organization=1

# Check top_items array in response:
"top_items": [
  {"food": "Tomatoes", "quantity": "150kg", "total_cost": "450.00", "order_count": 12},
  {"food": "Flour", "quantity": "200kg", "total_cost": "380.00", "order_count": 8}
]
```

### Expected Results
✅ Supplier list sorted by total spend  
✅ Accurate order counts per supplier  
✅ Delivery punctuality calculated correctly  
✅ Top items per supplier identified  
✅ Can filter by specific supplier  
✅ Average order value calculated

---

## Edge Case Testing

### EC1: Partial Tax Exemption
```bash
# Create order with mixed tax items
# Entry 1: Taxable (Prepared Food, 19% tax)
# Entry 2: Tax-exempt (Fresh Produce, 0% tax)

POST /ai/v1/shopping-list-entry/
{
  "shopping_list_recipe": 50,
  "food": 201,  # Prepared Meals
  "amount": 10,
  "unit_price": "15.00",
  "tax_rate": 5  # 19% tax rate
}

POST /ai/v1/shopping-list-entry/
{
  "shopping_list_recipe": 50,
  "food": 202,  # Fresh Vegetables
  "amount": 20,
  "unit_price": "5.00",
  "tax_rate": null  # Tax-exempt
}

# Expected Calculation:
# Subtotal: (10*15.00) + (20*5.00) = 250.00
# Tax: (150.00 * 0.19) + (100.00 * 0) = 28.50
# Total: 278.50
```

### EC2: Concurrent Approval Attempt
```bash
# Two managers try to approve same order simultaneously

# Manager 1 (should succeed):
POST /ai/v1/shopping-list-recipe/42/approve/
Authorization: Bearer {manager1_token}

# Manager 2 (should fail):
POST /ai/v1/shopping-list-recipe/42/approve/
Authorization: Bearer {manager2_token}

# Expected: 
# Manager 1: 200 OK, order approved
# Manager 2: 400 Bad Request, "Cannot transition from approved to approved"
```

### EC3: Large File Upload
```bash
# Try to upload 50MB PDF
POST /ai/v1/shopping-list-recipe/42/attachments/
file: @large-invoice.pdf (50MB)

# Expected: 400 Bad Request, "File too large. Max size: 25MB"
```

### EC4: Missing Tax Region
```bash
# Create order without tax_region
POST /ai/v1/shopping-list-recipe/
{
  "name": "Test Order",
  "space": 1,
  "tax_region": null
}

# Add entries with no tax_rate
# Expected: Falls back to organization's default tax region
# Or: tax_amount = 0 if no default
```

---

## Performance Benchmarks

### Load Testing
```bash
# Test 1: Create 1000 orders
ab -n 1000 -c 10 -H "Authorization: Bearer $TOKEN" \
   -p order.json -T application/json \
   https://api.zintli.app/ai/v1/shopping-list-recipe/

# Expected: < 500ms p95

# Test 2: Generate report for 1000 orders
ab -n 100 -c 5 -H "Authorization: Bearer $TOKEN" \
   "https://api.zintli.app/ai/v1/reports/orders/?period_start=2024-01-01&period_end=2024-12-31"

# Expected: < 2s p95

# Test 3: Upload 10MB image
time curl -X POST -F "file=@10mb-image.jpg" \
     -H "Authorization: Bearer $TOKEN" \
     https://api.zintli.app/ai/v1/shopping-list-recipe/42/attachments/

# Expected: < 10s on 4G connection
```

---

## Cleanup

```bash
# Remove test data
docker exec zintli_backend python manage.py shell

from cookbook.models import ShoppingListRecipe, OrderAttachment
# Delete test orders
ShoppingListRecipe.objects.filter(name__startswith='Test').delete()
# Delete test attachments
OrderAttachment.objects.filter(order__name__startswith='Test').delete()
```

---

## Automation

These scenarios can be automated using:

**Backend**: Django TestCase / pytest
```python
# Example: test_order_workflow.py
def test_submit_order_workflow():
    order = ShoppingListRecipe.objects.create(name="Test Order", ...)
    order.entries.create(food=..., amount=50, unit_price=3.00)
    
    response = client.post(f'/ai/v1/shopping-list-recipe/{order.id}/submit/')
    assert response.status_code == 200
    assert response.json()['status'] == 'submitted'
```

**Mobile**: Jest + React Native Testing Library
```typescript
// Example: order-workflow.test.tsx
test('submit order shows confirmation', async () => {
  const { getByText } = render(<OrdersScreen />);
  fireEvent.press(getByText('Submit'));
  await waitFor(() => expect(getByText('Submitted')).toBeInTheDocument());
});
```

---

**Quickstart Status**: ✅ COMPLETE  
**Scenarios Covered**: 5 user stories + 4 edge cases  
**Ready for Implementation**: YES  
**Date Completed**: 2025-10-15



