# Missing Professional Screens - Detailed Specifications

## Overview
These are the critical professional screens that must be created for Zintli's React Native implementation. They represent core F&B operations workflows that are missing from the current Tandoor consumer-focused implementation.

---

## 🚨 **HIGH PRIORITY SCREENS**

### 1. **Expense Dashboard Screen**
**File Path:** `app/(tabs)/reports/expense.tsx`  
**Purpose:** Supplier expense analytics and budget tracking  
**Target Users:** F&B Director, Head Chef  

#### Screen Components
```typescript
interface ExpenseDashboardProps {
  siteId?: string;
  period: 'week' | 'month' | 'quarter' | 'year';
  supplierId?: string;
}
```

#### Key Features
- **Supplier Spending Overview**
  - Total spend by supplier
  - Budget vs actual comparison
  - Variance percentage indicators
  - Trend charts (line/bar)

- **Period Selection**
  - Quick period buttons (This Week, This Month, etc.)
  - Custom date range picker
  - Period comparison toggle

- **Supplier Breakdown**
  - Top suppliers by volume
  - Top suppliers by cost
  - Supplier performance metrics
  - Cost variance alerts

- **Budget Tracking**
  - Budget utilization percentage
  - Over-budget indicators
  - Forecast projections
  - Cost saving opportunities

#### Mobile Optimizations
- **Touch-friendly charts** with zoom/pan
- **Swipe gestures** for period navigation
- **Pull-to-refresh** for data updates
- **Offline viewing** of cached data

---

### 2. **Invoice Processing Screen**
**File Path:** `app/(tabs)/procurement/invoice.tsx`  
**Purpose:** Invoice submission, matching, and approval workflow  
**Target Users:** F&B Director  

#### Screen Components
```typescript
interface InvoiceProcessingProps {
  invoiceId?: string;
  supplierId: string;
  siteId: string;
}
```

#### Key Features
- **Invoice Submission**
  - Photo capture of physical invoice
  - Manual entry form
  - Supplier selection
  - Invoice number and date
  - Total amount verification

- **Line Item Management**
  - Add/edit line items
  - Ingredient lookup and selection
  - Quantity and unit cost entry
  - Shopping list item matching
  - Discrepancy flagging

- **Shopping List Matching**
  - Automatic matching algorithm
  - Manual override capabilities
  - Unmatched items list
  - New product addition workflow

- **Approval Workflow**
  - Cost verification
  - Budget impact analysis
  - Approval/rejection actions
  - Comment system
  - Audit trail

#### Mobile Optimizations
- **Camera integration** for invoice photos
- **Voice input** for quantity entry
- **Barcode scanning** for ingredient lookup
- **Offline capability** with sync when online

---

### 3. **MEP Builder Screen**
**File Path:** `app/(tabs)/production/mep.tsx`  
**Purpose:** Production planning with recipe multipliers  
**Target Users:** Head Chef, Sous Chef  

#### Screen Components
```typescript
interface MEPBuilderProps {
  siteId: string;
  productionDate?: Date;
  recipes: RecipeVersion[];
}
```

#### Key Features
- **Recipe Selection**
  - Search and filter recipes
  - Recipe status indicators
  - Yield information display
  - Cost preview

- **Multiplier Controls**
  - Stepper controls for quantities
  - Batch size calculations
  - Yield adjustments
  - Cost impact preview

- **Ingredient Flattening**
  - Sub-recipe expansion
  - Unit conversions
  - Total quantities by ingredient
  - Cost aggregation

- **Shopping List Integration**
  - Add selected ingredients
  - Supplier preferences
  - Quantity aggregation
  - Export options

#### Mobile Optimizations
- **Touch-optimized steppers** for quantity input
- **Swipe gestures** for recipe navigation
- **Voice input** for quantity entry
- **Offline recipe viewing**

---

### 4. **Cost Variance Alerts Screen**
**File Path:** `app/(tabs)/alerts/cost-variance.tsx`  
**Purpose:** 15% cost increase notifications and management  
**Target Users:** F&B Director, Head Chef  

#### Screen Components
```typescript
interface CostVarianceAlertsProps {
  siteId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}
```

#### Key Features
- **Alert Dashboard**
  - Active alerts list
  - Severity indicators
  - Time since alert
  - Impact assessment

- **Cost Variance Details**
  - Before/after cost comparison
  - Percentage increase
  - Affected recipes list
  - Supplier information

- **Approval Actions**
  - Approve cost increase
  - Reject and revert
  - Request supplier quote
  - Find alternative suppliers

- **Impact Analysis**
  - Menu price impact
  - Profit margin effect
  - Customer impact
  - Competitive analysis

#### Mobile Optimizations
- **Push notifications** for critical alerts
- **Quick action buttons** for common responses
- **Swipe gestures** for alert management
- **Offline alert viewing**

---

### 5. **Multi-Site Dashboard Screen**
**File Path:** `app/(tabs)/dashboard/multi-site.tsx`  
**Purpose:** Cross-site overview for F&B Directors  
**Target Users:** F&B Director  

#### Screen Components
```typescript
interface MultiSiteDashboardProps {
  organizationId: string;
  selectedSites: string[];
  period: 'week' | 'month' | 'quarter';
}
```

#### Key Features
- **Site Overview**
  - Site performance comparison
  - Cost variance across sites
  - Recipe usage patterns
  - Staff activity metrics

- **Cross-Site Analytics**
  - Consolidated spending
  - Supplier performance
  - Cost optimization opportunities
  - Best practice sharing

- **Site Management**
  - Site selection interface
  - Site-specific actions
  - Cross-site operations
  - Site comparison tools

#### Mobile Optimizations
- **Site switching** with smooth transitions
- **Touch-friendly charts** for comparisons
- **Swipe gestures** for site navigation
- **Offline site data** caching

---

### 6. **Approval Workflow Screen**
**File Path:** `app/(tabs)/approvals/workflow.tsx`  
**Purpose:** Recipe approval and reversion interface  
**Target Users:** F&B Director, Head Chef  

#### Screen Components
```typescript
interface ApprovalWorkflowProps {
  siteId: string;
  pendingApprovals: ApprovalItem[];
  userRole: UserRole;
}
```

#### Key Features
- **Approval Queue**
  - Pending approvals list
  - Priority indicators
  - Time in queue
  - Requester information

- **Review Interface**
  - Recipe version comparison
  - Cost impact analysis
  - Change summary
  - Approval rationale

- **Decision Actions**
  - Approve with comments
  - Reject with feedback
  - Request modifications
  - Delegate to others

- **Audit Trail**
  - Approval history
  - Decision rationale
  - Timeline tracking
  - Compliance reporting

#### Mobile Optimizations
- **Touch-friendly approval** buttons
- **Swipe gestures** for quick decisions
- **Voice notes** for approval comments
- **Offline approval** with sync

---

## 📱 **MEDIUM PRIORITY SCREENS**

### 7. **Supplier Performance Screen**
**File Path:** `app/(tabs)/suppliers/performance.tsx`  
**Purpose:** Supplier analytics and performance metrics  
**Target Users:** F&B Director, Head Chef  

#### Key Features
- **Performance Metrics**
  - On-time delivery rate
  - Price stability score
  - Quality ratings
  - Order accuracy

- **Supplier Comparison**
  - Side-by-side metrics
  - Cost analysis
  - Performance trends
  - Recommendation engine

- **Contract Management**
  - Contract terms tracking
  - Renewal alerts
  - Performance reviews
  - Negotiation insights

### 8. **Production Tracking Screen**
**File Path:** `app/(tabs)/production/batch.tsx`  
**Purpose:** Actual vs planned yield recording  
**Target Users:** Head Chef, Sous Chef, CDP  

#### Key Features
- **Batch Recording**
  - Production date/time
  - Planned vs actual quantities
  - Yield percentage calculation
  - Quality notes

- **Performance Analysis**
  - Yield trends over time
  - Recipe optimization suggestions
  - Cost impact analysis
  - Staff performance metrics

### 9. **Cross-Site Shopping Screen**
**File Path:** `app/(tabs)/shopping/merge.tsx`  
**Purpose:** F&B Director procurement tools  
**Target Users:** F&B Director  

#### Key Features
- **Site Shopping Lists**
  - Individual site lists
  - Aggregated view
  - Supplier grouping
  - Cost optimization

- **Merge Operations**
  - Cross-site consolidation
  - Duplicate detection
  - Supplier negotiation
  - Bulk ordering

### 10. **Role Dashboard Screen**
**File Path:** `app/(tabs)/dashboard/role.tsx`  
**Purpose:** Role-specific interfaces  
**Target Users:** All roles  

#### Key Features
- **Role-Based Widgets**
  - F&B Director: Multi-site overview
  - Head Chef: Recipe management
  - Sous Chef: Production planning
  - CDP/Cook: Task execution

---

## 📱 **MOBILE-SPECIFIC SCREENS**

### 11. **Site Selection Screen**
**File Path:** `app/(auth)/site-selection.tsx`  
**Purpose:** Multi-site user site switching  
**Target Users:** Multi-site users  

#### Key Features
- **Site List**
  - Available sites
  - User permissions
  - Site status
  - Quick switching

- **Site Information**
  - Site details
  - Recent activity
  - Notifications
  - Quick actions

### 12. **Voice Input Screen**
**File Path:** `app/(tabs)/ingredients/voice.tsx`  
**Purpose:** Hands-free ingredient entry  
**Target Users:** All kitchen staff  

#### Key Features
- **Voice Recognition**
  - Ingredient name input
  - Quantity specification
  - Unit selection
  - Confirmation system

- **Hands-Free Operation**
  - Voice commands
  - Audio feedback
  - Error correction
  - Offline capability

### 13. **Barcode Scanner Screen**
**File Path:** `app/(tabs)/ingredients/scanner.tsx`  
**Purpose:** Ingredient lookup by barcode  
**Target Users:** All kitchen staff  

#### Key Features
- **Camera Integration**
  - Barcode scanning
  - Product lookup
  - Ingredient matching
  - Manual entry fallback

- **Quick Entry**
  - Instant ingredient lookup
  - Quantity input
  - Shopping list addition
  - Offline scanning

### 14. **Offline Sync Screen**
**File Path:** `app/(tabs)/settings/offline.tsx`  
**Purpose:** Offline capability management  
**Target Users:** All users  

#### Key Features
- **Sync Status**
  - Connection status
  - Sync progress
  - Conflict resolution
  - Background sync

- **Offline Management**
  - Data caching
  - Offline mode toggle
  - Sync scheduling
  - Storage management

---

## 🎯 **IMPLEMENTATION PRIORITY**

### Phase 1: Core Professional Features (Weeks 1-4)
1. Expense Dashboard
2. Invoice Processing
3. MEP Builder
4. Cost Variance Alerts

### Phase 2: Management Features (Weeks 5-8)
5. Multi-Site Dashboard
6. Approval Workflow
7. Supplier Performance
8. Production Tracking

### Phase 3: Advanced Features (Weeks 9-12)
9. Cross-Site Shopping
10. Role Dashboard
11. Site Selection
12. Voice Input

### Phase 4: Mobile Optimization (Weeks 13-16)
13. Barcode Scanner
14. Offline Sync
15. Performance optimization
16. User experience refinement

This comprehensive specification provides the foundation for implementing all critical professional screens needed for Zintli's React Native mobile application.
