# Orders Management Screen - Implementation Guide

**Created**: 2025-10-14  
**Status**: ✅ Complete  
**Location**: `zintli-mobile/app/(tabs)/orders.tsx`

---

## Overview

New **Orders** tab added to the mobile app to manage submitted shopping lists and purchase orders with approval workflow.

---

## Features

### 1. Order Status Workflow

```
Draft → Submitted → Approved → Completed
   ↓                    ↓
   └────── Cancel ──────┘
```

**Status Definitions**:
- **Draft**: Shopping list created but not submitted
- **Submitted**: Sent for approval
- **Approved**: Approved by manager, ready to order
- **Completed**: Order placed and received

---

### 2. Status Filters

Filter orders by status:
- **All**: Show all orders (default)
- **Draft**: Work in progress
- **Submitted**: Awaiting approval
- **Approved**: Ready to purchase
- **Completed**: Fulfilled orders

Each tab shows count: `Draft (5)`

---

### 3. Order Cards

Each order displays:
- **Status Icon** (color-coded)
- **Order Name** 
- **Supplier Name**
- **Item Count**
- **Total Cost** (if calculated)
- **Created Date**
- **Action Buttons** (based on status)

---

### 4. Status-Based Actions

**Draft Orders**:
- ✅ Submit for approval

**Submitted Orders**:
- ✅ Approve
- ❌ Cancel/Reject

**Approved Orders**:
- ✅ Mark as completed

**Completed Orders**:
- View only (no actions)

---

## User Interface

### Header
- Title: "Orders"
- Add button: Creates new shopping list

### Filter Bar
Horizontal scrollable tabs with counts

### Order List
Scrollable list with pull-to-refresh

### Empty State
When no orders:
- Icon + message
- "Create Shopping List" button

---

## Technical Implementation

### Files Created/Modified

1. ✅ `zintli-mobile/app/(tabs)/orders.tsx` - New orders screen
2. ✅ `zintli-mobile/app/(tabs)/_layout.tsx` - Added Orders tab
3. ✅ `zintli-mobile/src/services/backend-api.ts` - Added updateShoppingListStatus()

---

### Data Flow

```
Orders Screen
  ↓ loadOrders()
Backend API Service
  ↓ getShoppingLists()
Django API /api/shopping-list-recipe/
  ↓ Returns shopping lists
Transform to Order format
  ↓ Determine status
Display in UI with filters
```

---

### Status Determination Logic

Since ShoppingListRecipe doesn't have status field yet:

```typescript
const determineStatus = (list: any): 'draft' | 'submitted' | 'approved' | 'completed' => {
  if (list.status) return list.status; // If field exists
  if (list.completed_at) return 'completed';
  if (list.approved_at) return 'approved';
  if (list.submitted_at) return 'submitted';
  return 'draft';
};
```

---

### Status Update Flow

```typescript
handleOrderAction(order, 'submit')
  ↓
Confirmation dialog
  ↓ User confirms
updateShoppingListStatus(id, 'submitted')
  ↓
PATCH /api/shopping-list-recipe/{id}/
  ↓ body: { status: 'submitted' }
Clear cache + reload
  ↓
Orders list refreshes
```

---

## Backend Requirements

### Required: Add Status Field to ShoppingListRecipe

The backend model needs a status field:

```python
# In zintli/cookbook/models.py - ShoppingListRecipe

STATUS_CHOICES = [
    ('draft', 'Draft'),
    ('submitted', 'Submitted'),
    ('approved', 'Approved'),
    ('completed', 'Completed'),
]

status = models.CharField(
    max_length=20,
    choices=STATUS_CHOICES,
    default='draft',
    db_index=True
)
submitted_at = models.DateTimeField(null=True, blank=True)
approved_at = models.DateTimeField(null=True, blank=True)
approved_by = models.ForeignKey(
    User, 
    on_delete=models.SET_NULL, 
    null=True, 
    blank=True,
    related_name='approved_shopping_lists'
)
completed_at = models.DateTimeField(null=True, blank=True)
```

### Migration Needed

```bash
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py makemigrations cookbook --name add_shopping_list_status_workflow
docker exec zintli_backend /opt/recipes/venv/bin/python manage.py migrate
```

### Serializer Update

```python
# In zintli/cookbook/serializer.py - ShoppingListRecipeSerializer

class Meta:
    model = ShoppingListRecipe
    fields = (
        'id', 'name', 'servings', 'recipe', 'mealplan', 'created_by',
        'status', 'submitted_at', 'approved_at', 'approved_by', 'completed_at',  # Added
    )
    read_only_fields = ('id', 'created_by', 'approved_by')
```

---

## UI/UX Features

### Visual Indicators

**Status Colors**:
- Draft: Gray (`COLORS.textMuted`)
- Submitted: Orange (`COLORS.warning`)
- Approved: Green (`COLORS.success`)
- Completed: Blue (`COLORS.primary`)

**Status Icons**:
- Draft: `document-outline`
- Submitted: `send-outline`
- Approved: `checkmark-circle-outline`
- Completed: `checkmark-done-circle`

---

### Interaction Patterns

**Tap Order Card**: View order details (shopping-list-detail screen)

**Tap Action Button**: Confirmation dialog → API call → Reload

**Pull Down**: Refresh orders list

---

## User Workflows

### Workflow 1: Submit Shopping List for Approval

1. User creates shopping list
2. Adds items
3. Navigates to Orders tab
4. List appears as "Draft"
5. Taps "Submit" button
6. Confirms in dialog
7. Status changes to "Submitted"
8. Manager receives notification (future)

### Workflow 2: Approve Order

1. Manager navigates to Orders tab
2. Filters by "Submitted"
3. Reviews order details
4. Taps "Approve" button
5. Confirms
6. Status changes to "Approved"
7. Purchaser can now order

### Workflow 3: Complete Order

1. Purchaser places order with supplier
2. Receives goods
3. Navigates to Orders tab
4. Finds approved order
5. Taps "Complete" button
6. Confirms
7. Status changes to "Completed"
8. Order archived

---

## Error Handling

### Network Errors
- Shows error message
- Provides retry via pull-to-refresh
- Data persists in cache

### API Errors
- Alert dialog with error message
- Logs detailed error to console
- Doesn't crash app

### Empty States
- No orders: Shows create button
- No filtered orders: Shows filter message

---

## Performance

### Optimizations
- ✅ Pull-to-refresh for manual reload
- ✅ useFocusEffect for auto-reload on tab focus
- ✅ Loading skeletons during fetch
- ✅ Cached shopping list data
- ✅ Efficient filtering (client-side)

---

## Accessibility

- ✅ Proper labels for screen readers
- ✅ Touch targets ≥ 44x44 pts
- ✅ Color + icon for status (not just color)
- ✅ Clear button labels

---

## Future Enhancements

### Phase 2 Features
- [ ] Add comments/notes to orders
- [ ] Attach receipts/invoices
- [ ] Track delivery dates
- [ ] Push notifications for status changes
- [ ] Bulk actions (approve multiple)
- [ ] Search/filter by supplier
- [ ] Date range filtering

### Phase 3 Features
- [ ] Invoice integration
- [ ] Cost tracking and comparison
- [ ] Approval routing (multi-level)
- [ ] Budget limits and warnings
- [ ] Export to PDF/Excel
- [ ] Analytics dashboard

---

## Testing Checklist

### Functional Testing
- [ ] Orders load from API
- [ ] Status filters work
- [ ] Can submit draft order
- [ ] Can approve submitted order
- [ ] Can complete approved order
- [ ] Can cancel submitted order
- [ ] Status changes save to database
- [ ] Pull-to-refresh works
- [ ] Empty states show correctly

### UI Testing
- [ ] Status colors correct
- [ ] Status icons correct
- [ ] Badges display properly
- [ ] Action buttons show/hide correctly
- [ ] Confirmation dialogs work
- [ ] Navigation to details works
- [ ] Loading skeletons show
- [ ] Responsive layout

### Error Testing
- [ ] Network error handling
- [ ] API error handling
- [ ] Invalid order ID
- [ ] Empty list handling

---

## Known Limitations

### Current
- ShoppingListRecipe model doesn't have `status` field yet
- Status determined by heuristics (completed_at, etc.)
- Total cost calculation basic (needs invoice integration)
- No approval routing (manager assignment)

### Workarounds
- Status defaults to 'draft'
- Uses updateShoppingListStatus() when field exists
- Graceful degradation if backend doesn't support status

---

## API Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/shopping-list-recipe/` | GET | Load all shopping lists |
| `/api/shopping-list-recipe/{id}/` | PATCH | Update status |

---

## Code Examples

### Load Orders
```typescript
const shoppingLists = await backendService.getShoppingLists();
const orders = shoppingLists.map(list => ({
  id: list.id,
  name: list.name,
  status: determineStatus(list),
  supplier: list.supplier,
  items: list.items,
}));
```

### Update Status
```typescript
await backendService.updateShoppingListStatus(orderId, 'submitted');
```

### Filter Orders
```typescript
const filtered = orders.filter(o => {
  if (selectedFilter === 'all') return true;
  return o.status === selectedFilter;
});
```

---

## Screenshots (To Be Added)

1. Orders list with multiple statuses
2. Draft order with submit button
3. Submitted order with approve/cancel buttons
4. Approved order with complete button
5. Empty state
6. Confirmation dialog

---

**Document Version**: 1.0  
**Author**: James (Full Stack Developer)  
**Status**: Ready for Testing

