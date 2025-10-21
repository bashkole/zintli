# Ingredient Management - Test Scenarios

**Project**: Zintli Mobile App  
**Feature**: Ingredient Management  
**Version**: 1.0  
**Last Updated**: 2025-10-14

---

## Test Coverage Summary

| Category | Scenarios | Status |
|----------|-----------|--------|
| Create Flow | 5 | ⏳ Pending |
| Edit Flow | 6 | ⏳ Pending |
| Barcode Scanning | 4 | ⏳ Pending |
| Cost Calculation | 3 | ⏳ Pending |
| Supplier Management | 3 | ⏳ Pending |
| Validation | 5 | ⏳ Pending |
| Error Handling | 6 | ⏳ Pending |
| Performance | 3 | ⏳ Pending |

**Total Scenarios**: 35

---

## Test Scenario Template

Each scenario includes:
- **ID**: Unique identifier
- **Priority**: Critical / High / Medium / Low
- **Type**: Functional / Integration / E2E / Performance
- **Preconditions**: What must be true before starting
- **Steps**: Numbered actions to perform
- **Expected Results**: What should happen
- **Actual Results**: What actually happened (filled during testing)
- **Status**: Pass / Fail / Blocked / Not Tested
- **Notes**: Additional observations

---

## 1. Create Flow Scenarios

### TC-CREATE-001: Create Ingredient with All Fields

**Priority**: Critical  
**Type**: E2E

**Preconditions**:
- User logged in
- At least one supplier account exists
- User on Ingredients tab

**Steps**:
1. Tap "+" button to create new ingredient
2. Enter name: "Fresh Basil"
3. Select category: "Vegetables"
4. Enter preferred unit: "bunch"
5. Tap barcode scan button
6. Scan barcode: "1234567890123"
7. Confirm barcode in dialog
8. Select supplier: "Metro Cash & Carry"
9. Enter pack size: "12"
10. Enter pack cost: "4.50"
11. Verify unit cost shows "€0.3750 / bunch"
12. Enter calories: "23"
13. Enter protein: "3.2"
14. Enter carbs: "2.6"
15. Enter fat: "0.6"
16. Add conversion: 1 bunch = 50 g
17. Add variant: Barcode "9876543210987", Size "500g", Price "8.50"
18. Tap "Add Ingredient"
19. Verify redirect to ingredients list
20. Verify "Fresh Basil" appears in list

**Expected Results**:
- [ ] Ingredient created without errors
- [ ] All fields saved correctly to database
- [ ] Ingredient appears in list
- [ ] Barcode scannable from list
- [ ] Cost calculated correctly: €0.3750
- [ ] Variant visible in edit mode

**Actual Results**:

**Status**: ⏳ Not Tested

**Notes**:

---

### TC-CREATE-002: Create Ingredient with Minimal Fields

**Priority**: High  
**Type**: Functional

**Preconditions**:
- User logged in
- User on Ingredients tab

**Steps**:
1. Tap "+" button
2. Enter name: "Salt"
3. Select category: "Spices"
4. Enter preferred unit: "g"
5. Tap "Add Ingredient"

**Expected Results**:
- [ ] Ingredient created successfully
- [ ] Only required fields saved
- [ ] Optional fields null/empty
- [ ] Appears in list

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-CREATE-003: Create Ingredient with Supplier Cost

**Priority**: Critical  
**Type**: Functional

**Preconditions**:
- User logged in
- "Metro Cash & Carry" supplier exists

**Steps**:
1. Create new ingredient "Test Item"
2. Category: "Other"
3. Preferred unit: "kg"
4. Select supplier: "Metro Cash & Carry"
5. Pack size: "25"
6. Pack cost: "50.00"
7. Observe unit cost display
8. Save ingredient

**Expected Results**:
- [ ] Unit cost calculates to €2.0000 / kg
- [ ] Unit cost displays in real-time
- [ ] Unit cost saves to database
- [ ] Cost visible in ingredient list

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-CREATE-004: Create Ingredient with Variants

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- User logged in

**Steps**:
1. Create new ingredient "Flour"
2. Category: "Grains"
3. Preferred unit: "kg"
4. Toggle "Has Barcode" on
5. Add variant: Barcode "111", Size "1kg", Price "2.50"
6. Add variant: Barcode "222", Size "5kg", Price "10.00"
7. Add variant: Barcode "333", Size "25kg", Price "45.00"
8. Save ingredient
9. Edit ingredient
10. Verify 3 variants visible

**Expected Results**:
- [ ] All 3 variants save
- [ ] Variants load in edit mode
- [ ] Can add/edit/remove variants
- [ ] Unique barcode validation works

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-CREATE-005: Create Ingredient with Nutritional Data

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- User logged in

**Steps**:
1. Create new ingredient "Chicken Breast"
2. Category: "Meat"
3. Preferred unit: "kg"
4. Enter nutritional values:
   - Calories: 165
   - Protein: 31
   - Carbs: 0
   - Fat: 3.6
   - Fiber: 0
   - Sodium: 74
5. Save ingredient
6. Edit ingredient
7. Verify all nutritional values loaded

**Expected Results**:
- [ ] All nutritional values save
- [ ] Values load correctly in edit mode
- [ ] Decimal values supported
- [ ] Zero values allowed

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 2. Edit Flow Scenarios

### TC-EDIT-001: Edit Ingredient - Data Loads Correctly

**Priority**: Critical  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" ingredient exists with all fields populated (from TC-CREATE-001)

**Steps**:
1. Navigate to Ingredients tab
2. Tap "Fresh Basil" to edit
3. Observe all form fields

**Expected Results**:
- [ ] Name: "Fresh Basil"
- [ ] Category: "Vegetables" selected
- [ ] Preferred unit: "bunch"
- [ ] Barcode: "1234567890123"
- [ ] Supplier: "Metro Cash & Carry" selected
- [ ] Pack size: "12"
- [ ] Pack cost: "4.50"
- [ ] Unit cost: "€0.3750 / bunch" displayed
- [ ] Calories: "23"
- [ ] Protein: "3.2"
- [ ] Carbs: "2.6"
- [ ] Fat: "0.6"
- [ ] Conversion: 1 bunch = 50 g
- [ ] 1 variant visible
- [ ] No console errors

**Actual Results**:

**Status**: ⏳ Not Tested

**Notes**:

---

### TC-EDIT-002: Edit Ingredient - Modify Cost

**Priority**: Critical  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" ingredient exists (from TC-CREATE-001)

**Steps**:
1. Edit "Fresh Basil"
2. Change pack cost from "4.50" to "5.40"
3. Observe unit cost display
4. Save changes
5. Return to list
6. Edit again
7. Verify new cost

**Expected Results**:
- [ ] Unit cost updates to "€0.4500 / bunch" immediately
- [ ] Save succeeds without error
- [ ] List shows updated cost
- [ ] Edit screen shows new values
- [ ] Database persists changes

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-EDIT-003: Edit Ingredient - Change Supplier

**Priority**: High  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" exists with supplier "Metro Cash & Carry"
- Another supplier "Sligro" exists

**Steps**:
1. Edit "Fresh Basil"
2. Change supplier to "Sligro"
3. Observe form
4. Save changes
5. Edit again

**Expected Results**:
- [ ] Supplier changes in dropdown
- [ ] Pack info still visible
- [ ] Save succeeds
- [ ] New supplier persists
- [ ] Cost info intact

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-EDIT-004: Edit Ingredient - Add Variant

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" exists with 1 variant

**Steps**:
1. Edit "Fresh Basil"
2. Tap "Add Variant"
3. Enter barcode: "4444555566667"
4. Enter size: "1kg"
5. Enter price: "15.00"
6. Tap "Add"
7. Verify variant appears
8. Save ingredient
9. Edit again
10. Verify 2 variants

**Expected Results**:
- [ ] Variant added to list
- [ ] Variant saves to database
- [ ] Both variants load correctly
- [ ] Can remove variants

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-EDIT-005: Edit Ingredient - Update Nutritional Values

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" exists with nutritional values

**Steps**:
1. Edit "Fresh Basil"
2. Change calories from "23" to "25"
3. Change protein from "3.2" to "3.5"
4. Save changes
5. Edit again

**Expected Results**:
- [ ] Changes save successfully
- [ ] Updated values load correctly
- [ ] Other values unchanged

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-EDIT-006: Edit Ingredient - Modify Conversion

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" exists with conversion

**Steps**:
1. Edit "Fresh Basil"
2. Change equivalent quantity from "50" to "60"
3. Save changes
4. Edit again

**Expected Results**:
- [ ] Conversion saves
- [ ] New value loads
- [ ] Calculation correct

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 3. Barcode Scanning Scenarios

### TC-BARCODE-001: Scan Barcode in Create Mode

**Priority**: Critical  
**Type**: Integration

**Preconditions**:
- User on create ingredient screen
- Device has camera permission

**Steps**:
1. Start creating new ingredient
2. Tap "Scan" button next to barcode field
3. Camera view opens
4. Scan barcode: "5449000000996"
5. Dialog appears: "Barcode: 5449000000996. Use this barcode?"
6. Tap "Use Barcode"
7. Observe barcode field

**Expected Results**:
- [ ] Camera opens successfully
- [ ] Barcode detected correctly
- [ ] Confirmation dialog shows correct barcode
- [ ] On confirm, returns to create screen
- [ ] Barcode field populated: "5449000000996"
- [ ] Other fields still empty/unchanged
- [ ] No console errors

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-BARCODE-002: Scan Barcode in Edit Mode

**Priority**: Critical  
**Type**: Integration

**Preconditions**:
- "Fresh Basil" exists with ID 123

**Steps**:
1. Edit "Fresh Basil" (ID: 123)
2. Note current barcode: "1234567890123"
3. Note ingredient name: "Fresh Basil"
4. Tap "Scan" button
5. Scan new barcode: "5449000000996"
6. Tap "Use Barcode" in dialog
7. Verify screen state

**Expected Results**:
- [ ] Camera opens
- [ ] Returns to edit screen (not ingredient list)
- [ ] Still editing "Fresh Basil" (ID: 123)
- [ ] Barcode field updated to "5449000000996"
- [ ] All other fields still populated
- [ ] Name still "Fresh Basil"
- [ ] Pack size, cost, etc. unchanged
- [ ] No data loss

**Actual Results**:

**Status**: ⏳ Not Tested

**Notes**: This was a previous bug - ID not preserved during scan

---

### TC-BARCODE-003: Cancel Barcode Scan

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- User editing ingredient

**Steps**:
1. Edit "Fresh Basil"
2. Tap "Scan" button
3. Camera opens
4. Scan barcode: "1111111111111"
5. Dialog appears
6. Tap "Cancel"

**Expected Results**:
- [ ] Dialog closes
- [ ] Barcode field unchanged
- [ ] Can scan again
- [ ] All data intact

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-BARCODE-004: Scan Invalid Barcode

**Priority**: Low  
**Type**: Error Handling

**Preconditions**:
- User scanning barcode

**Steps**:
1. Start creating ingredient
2. Tap "Scan"
3. Scan invalid/unreadable barcode
4. Observe behavior

**Expected Results**:
- [ ] Error message shown
- [ ] Can retry scan
- [ ] No crash
- [ ] Graceful handling

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 4. Cost Calculation Scenarios

### TC-COST-001: Real-time Unit Cost Calculation

**Priority**: High  
**Type**: Functional

**Preconditions**:
- User creating/editing ingredient
- Preferred unit is "kg"

**Steps**:
1. Enter pack size: "10"
2. Observe unit cost (should not show yet)
3. Enter pack cost: "25.00"
4. Observe unit cost display updates
5. Change pack size to "20"
6. Observe unit cost updates again
7. Change pack cost to "30.00"
8. Observe unit cost updates

**Expected Results**:
- [ ] After entering both values: "€2.5000 / kg"
- [ ] After changing size to 20: "€1.2500 / kg"
- [ ] After changing cost to 30: "€1.5000 / kg"
- [ ] Updates immediately (no delay)
- [ ] Displays 4 decimal places
- [ ] No console errors

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-COST-002: Cost Calculation with Zero Values

**Priority**: Medium  
**Type**: Error Handling

**Preconditions**:
- User creating ingredient

**Steps**:
1. Enter pack size: "0"
2. Enter pack cost: "10.00"
3. Observe unit cost
4. Change pack size to "10"
5. Change pack cost to "0"
6. Observe unit cost

**Expected Results**:
- [ ] Pack size 0: No unit cost shown (or "N/A")
- [ ] Pack cost 0: Shows "€0.0000"
- [ ] No division by zero error
- [ ] No crash

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-COST-003: Cost Calculation with Invalid Input

**Priority**: Medium  
**Type**: Error Handling

**Preconditions**:
- User creating ingredient

**Steps**:
1. Enter pack size: "abc"
2. Enter pack cost: "xyz"
3. Observe unit cost
4. Try to save

**Expected Results**:
- [ ] Invalid input highlighted
- [ ] Unit cost not shown
- [ ] Validation prevents save
- [ ] User-friendly error message

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 5. Supplier Management Scenarios

### TC-SUPPLIER-001: Load Supplier Dropdown

**Priority**: Critical  
**Type**: Integration

**Preconditions**:
- User has 3 active supplier accounts
- User creating ingredient

**Steps**:
1. Open create ingredient screen
2. Observe supplier section
3. Wait for suppliers to load
4. Tap supplier dropdown

**Expected Results**:
- [ ] Dropdown shows loading initially
- [ ] All 3 suppliers appear
- [ ] Supplier names correct
- [ ] Can select supplier
- [ ] Selected supplier highlighted

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-SUPPLIER-002: No Suppliers Available

**Priority**: Medium  
**Type**: Error Handling

**Preconditions**:
- User has no supplier accounts
- User creating ingredient

**Steps**:
1. Open create ingredient screen
2. Observe supplier section

**Expected Results**:
- [ ] Dropdown empty or hidden
- [ ] Helpful message shown: "No suppliers. Add one in Settings."
- [ ] Can still create ingredient
- [ ] Pack info fields still work

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-SUPPLIER-003: Supplier API Failure

**Priority**: High  
**Type**: Error Handling

**Preconditions**:
- Backend is down or API returns error
- User creating ingredient

**Steps**:
1. Disconnect network or simulate API error
2. Open create ingredient screen
3. Observe supplier section

**Expected Results**:
- [ ] Error message shown
- [ ] Retry option available
- [ ] Rest of form still works
- [ ] Can create ingredient without supplier
- [ ] No crash

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 6. Validation Scenarios

### TC-VAL-001: Required Fields Validation

**Priority**: Critical  
**Type**: Functional

**Preconditions**:
- User creating ingredient

**Steps**:
1. Leave name blank
2. Leave category unselected
3. Leave preferred unit blank
4. Tap "Add Ingredient"

**Expected Results**:
- [ ] Alert shows: "Ingredient name is required"
- [ ] Form not submitted
- [ ] Can fix and retry

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-VAL-002: Numeric Field Validation

**Priority**: High  
**Type**: Functional

**Preconditions**:
- User creating ingredient

**Steps**:
1. Enter pack size: "-5"
2. Enter pack cost: "-10.00"
3. Enter calories: "abc"
4. Tap "Add Ingredient"

**Expected Results**:
- [ ] Validation errors shown
- [ ] Negative values rejected
- [ ] Non-numeric values rejected
- [ ] Form not submitted

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-VAL-003: Barcode Format Validation

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- User creating ingredient

**Steps**:
1. Enter barcode: "123" (too short)
2. Try to save
3. Enter barcode: "abcdefghijklm" (not numeric)
4. Try to save

**Expected Results**:
- [ ] Validation message for invalid format
- [ ] EAN-13 format enforced
- [ ] Can save without barcode

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-VAL-004: Duplicate Barcode Detection

**Priority**: High  
**Type**: Functional

**Preconditions**:
- "Fresh Basil" exists with barcode "1234567890123"

**Steps**:
1. Create new ingredient "Test"
2. Enter same barcode: "1234567890123"
3. Try to save

**Expected Results**:
- [ ] Warning/error about duplicate barcode
- [ ] Option to continue or change
- [ ] Can link to existing ingredient

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-VAL-005: Variant Barcode Uniqueness

**Priority**: Medium  
**Type**: Functional

**Preconditions**:
- User adding variants to ingredient

**Steps**:
1. Add variant with barcode "111"
2. Try to add another variant with barcode "111"

**Expected Results**:
- [ ] Error: "Barcode already used in another variant"
- [ ] Cannot add duplicate
- [ ] Can use unique barcode

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 7. Error Handling Scenarios

### TC-ERROR-001: Network Disconnected on Load

**Priority**: Critical  
**Type**: Error Handling

**Preconditions**:
- "Fresh Basil" exists in database
- Network disconnected

**Steps**:
1. Disconnect network/WiFi
2. Navigate to Ingredients tab
3. Tap "Fresh Basil"
4. Observe behavior

**Expected Results**:
- [ ] Loading spinner shows
- [ ] Error message: "Failed to load ingredient. Check connection."
- [ ] Retry button available
- [ ] No crash
- [ ] No blank screen

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-ERROR-002: Network Disconnected on Save

**Priority**: Critical  
**Type**: Error Handling

**Preconditions**:
- User editing ingredient
- Network disconnected before save

**Steps**:
1. Edit "Fresh Basil"
2. Change pack cost to "10.00"
3. Disconnect network
4. Tap "Save Changes"
5. Observe behavior

**Expected Results**:
- [ ] Loading indicator shows
- [ ] Error message: "Failed to save. Check connection."
- [ ] Retry button available
- [ ] Changes not lost
- [ ] Can retry when connected

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-ERROR-003: Invalid Ingredient ID

**Priority**: High  
**Type**: Error Handling

**Preconditions**:
- User has ingredient list

**Steps**:
1. Manually navigate to /edit-ingredient with params.id = 99999 (non-existent)
2. Observe behavior

**Expected Results**:
- [ ] Loading shows
- [ ] Error: "Ingredient not found"
- [ ] Button to return to list
- [ ] No crash

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-ERROR-004: API Returns 500 Error

**Priority**: High  
**Type**: Error Handling

**Preconditions**:
- Backend configured to return 500 error

**Steps**:
1. Trigger API call that returns 500
2. Observe error handling

**Expected Results**:
- [ ] User-friendly message shown
- [ ] Technical error logged to console
- [ ] Retry option
- [ ] No crash

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-ERROR-005: Timeout on API Call

**Priority**: Medium  
**Type**: Error Handling

**Preconditions**:
- Network latency very high

**Steps**:
1. Simulate slow network
2. Try to load ingredients
3. Wait for timeout

**Expected Results**:
- [ ] Loading indicator shows
- [ ] Times out after reasonable time (30s)
- [ ] Error message shown
- [ ] Can retry

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-ERROR-006: Malformed API Response

**Priority**: Medium  
**Type**: Error Handling

**Preconditions**:
- API returns invalid JSON

**Steps**:
1. Configure API to return malformed JSON
2. Load ingredient
3. Observe behavior

**Expected Results**:
- [ ] Parse error caught
- [ ] User-friendly message
- [ ] Error logged
- [ ] No crash

**Actual Results**:

**Status**: ⏳ Not Tested

---

## 8. Performance Scenarios

### TC-PERF-001: Load Ingredient List with 100+ Items

**Priority**: Medium  
**Type**: Performance

**Preconditions**:
- Database has 150 ingredients

**Steps**:
1. Navigate to Ingredients tab
2. Measure load time
3. Scroll through list
4. Observe responsiveness

**Expected Results**:
- [ ] Loads in < 3 seconds
- [ ] Smooth scrolling (60fps)
- [ ] No lag when scrolling
- [ ] Images load progressively
- [ ] Memory usage acceptable

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-PERF-002: Rapid Edit/Save Cycles

**Priority**: Medium  
**Type**: Performance

**Preconditions**:
- Several ingredients exist

**Steps**:
1. Edit ingredient A, save
2. Immediately edit ingredient B, save
3. Edit ingredient C, save
4. Edit ingredient A again
5. Repeat 10 times

**Expected Results**:
- [ ] All saves succeed
- [ ] No race conditions
- [ ] No stale data
- [ ] Cache invalidates correctly
- [ ] No memory leaks

**Actual Results**:

**Status**: ⏳ Not Tested

---

### TC-PERF-003: Large Form with Many Fields

**Priority**: Low  
**Type**: Performance

**Preconditions**:
- User creating ingredient with many fields

**Steps**:
1. Fill all fields (name, category, barcode, supplier, pack, cost, all nutritional values, conversion, 5 variants)
2. Make changes to various fields
3. Observe performance
4. Save

**Expected Results**:
- [ ] Form remains responsive
- [ ] No input lag
- [ ] Calculations update quickly
- [ ] Save completes in < 2s
- [ ] No UI freezes

**Actual Results**:

**Status**: ⏳ Not Tested

---

## Test Execution Checklist

### Pre-Test Setup
- [ ] Backend running and accessible
- [ ] Mobile app builds successfully
- [ ] Test database populated with sample data
- [ ] Network conditions controllable
- [ ] Test accounts created
- [ ] Camera permissions granted

### Test Environment
- [ ] Device/Emulator: _______________
- [ ] OS Version: _______________
- [ ] App Version: _______________
- [ ] Backend Version: _______________
- [ ] Date: _______________
- [ ] Tester: _______________

### Post-Test Actions
- [ ] All scenarios executed
- [ ] Results documented
- [ ] Bugs filed for failures
- [ ] Screenshots attached for issues
- [ ] Test report generated
- [ ] Team notified of results

---

## Bug Report Template

**Bug ID**: BUG-XXX  
**Severity**: Critical / High / Medium / Low  
**Status**: Open / In Progress / Fixed / Closed

**Test Scenario**: TC-XXX-XXX

**Description**:
[Brief description of the issue]

**Steps to Reproduce**:
1. 
2. 
3. 

**Expected Behavior**:
[What should happen]

**Actual Behavior**:
[What actually happens]

**Screenshots**:
[Attach screenshots]

**Console Logs**:
```
[Paste relevant console logs]
```

**Environment**:
- Device: 
- OS: 
- App Version: 

**Workaround** (if any):
[Temporary solution]

---

**Document Version**: 1.0  
**Created**: 2025-10-14  
**Last Updated**: 2025-10-14

