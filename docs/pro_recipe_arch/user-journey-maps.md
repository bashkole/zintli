# User Journey Maps - Professional Recipe System

## Overview

This document maps the complete user journeys for all roles in the Professional Recipe system, including the newly identified **Expense Tracking & Invoice Management** workflow. These journeys help identify missing steps and ensure comprehensive workflow coverage.

---

## 1. F&B DIRECTOR JOURNEY

### 1.1 Organization Setup & Management

**Journey**: Initial system setup and ongoing management

```mermaid
graph TD
    A[System Admin creates org] --> B[F&B Director receives invitation]
    B --> C[Login & setup profile]
    C --> D[Create first site]
    D --> E[Setup suppliers & contracts]
    E --> F[Configure pricing margins]
    F --> G[Invite Head Chefs]
    G --> H[Review multi-site dashboard]
    
    H --> I[Monitor cost variances]
    H --> J[Approve/revert recipes]
    H --> K[Merge cross-site shopping lists]
    H --> L[Review expense dashboards]
```

**Key Touchpoints:**
- Multi-site dashboard with cost overview
- Cross-site shopping list merge interface
- Expense tracking dashboard (NEW)
- Recipe approval/reversion workflow
- Supplier expense analytics (NEW)

### 1.2 Expense Tracking & Supplier Analytics Journey (NEW)

**Journey**: Track supplier expenses and analyze spending patterns

```mermaid
graph TD
    A[Receive shopping list from sites] --> B[Review cross-site procurement needs]
    B --> C[Place orders with suppliers]
    C --> D[Receive invoices from suppliers]
    D --> E[Submit invoice to system]
    E --> F[System matches invoice items to shopping list]
    F --> G[Resolve discrepancies if any]
    G --> H[Approve invoice for payment]
    H --> I[System updates actual costs]
    I --> J[Reset shopping lists]
    J --> K[Add new products if needed]
    K --> L[Generate expense reports]
    L --> M[Review supplier expense dashboard]
```

**Missing Steps Identified:**
- Invoice submission interface
- Invoice-to-shopping-list matching algorithm
- Discrepancy resolution workflow
- New product addition workflow
- Expense report generation

---

## 2. HEAD CHEF JOURNEY

### 2.1 Recipe Development & Management

**Journey**: Complete recipe lifecycle from creation to approval

```mermaid
graph TD
    A[Login to system] --> B[Select current site]
    B --> C[Create new recipe]
    C --> D[Add ingredients with quantities]
    D --> E[Set yields and portions]
    E --> F[Calculate costs automatically]
    F --> G[Add nutrition information]
    G --> H[Set allergens and CCP]
    H --> I[Save as DRAFT]
    I --> J[Test recipe in kitchen]
    J --> K[Update based on testing]
    K --> L[Submit for TEST status]
    L --> M[Operational approval]
    M --> N[Recipe becomes APPROVED]
    
    N --> O[Monitor cost changes]
    O --> P{Cost increase ≥15%?}
    P -->|Yes| Q[Status → PENDING RE-APPROVAL]
    P -->|No| R[Silent cost update]
    Q --> S[Notify F&B Director]
```

### 2.2 Production Planning & MEP

**Journey**: Plan production and manage ingredient requirements

```mermaid
graph TD
    A[Review production schedule] --> B[Select recipes for production]
    B --> C[Set production quantities]
    C --> D[Open MEP Builder]
    D --> E[Add recipes with multipliers]
    E --> F[System flattens sub-recipes]
    F --> G[Review ingredient requirements]
    G --> H[Add items to shopping list]
    H --> I[Export MEP to kitchen]
    I --> J[Track production execution]
    J --> K[Update yields based on actual]
    K --> L[Adjust future recipes]
```

**Missing Steps Identified:**
- Production schedule integration
- Actual yield tracking interface
- Recipe adjustment based on production feedback

---

## 3. SOUS CHEF JOURNEY

### 3.1 Daily Production Execution

**Journey**: Execute daily production using MEP and manage shopping

```mermaid
graph TD
    A[Check daily production list] --> B[Open MEP for today's recipes]
    B --> C[Review ingredient requirements]
    C --> D[Check current shopping list]
    D --> E[Add missing items to shopping list]
    E --> F[Execute production]
    F --> G[Track actual vs planned quantities]
    G --> H[Update production notes]
    H --> I[Report any issues]
    I --> J[Mark production complete]
```

### 3.2 Shopping List Management

**Journey**: Manage site-specific shopping lists

```mermaid
graph TD
    A[Access shopping list] --> B[Review current items]
    B --> C[Group by supplier]
    C --> D[Edit quantities if needed]
    D --> E[Add manual items]
    E --> F[Export for procurement]
    F --> G[Submit to F&B Director]
    G --> H[Track order status]
    H --> I[Receive goods]
    I --> J[Update inventory status]
```

**Missing Steps Identified:**
- Order status tracking
- Goods receipt confirmation
- Inventory status updates

---

## 4. CHEF R&D JOURNEY

### 4.1 Recipe Development & Testing

**Journey**: Develop and test new recipes

```mermaid
graph TD
    A[Access R&D workspace] --> B[Create experimental recipe]
    B --> C[Set provisional ingredients]
    C --> D[Estimate costs and nutrition]
    D --> E[Document testing process]
    E --> F[Conduct kitchen tests]
    F --> G[Record actual yields]
    G --> H[Adjust recipe based on results]
    H --> I[Submit for Head Chef review]
    I --> J[Iterate based on feedback]
    J --> K[Finalize recipe]
    K --> L[Submit for approval]
```

---

## 5. CDP/COOK JOURNEY

### 5.1 Production Execution

**Journey**: Execute approved recipes in production

```mermaid
graph TD
    A[Access approved recipes] --> B[Select recipe for production]
    B --> C[Review ingredients and quantities]
    C --> D[Check allergens and CCP]
    D --> E[Gather ingredients]
    E --> F[Follow method steps]
    F --> G[Record actual quantities used]
    G --> H[Monitor cooking times]
    H --> I[Check final yield]
    I --> J[Record production feedback]
    J --> K[Label finished product]
```

---

## 6. EXPENSE TRACKING WORKFLOW (NEW)

### 6.1 Invoice Processing Journey

**Journey**: Process supplier invoices and track expenses

```mermaid
graph TD
    A[Receive invoice from supplier] --> B[F&B Director logs invoice]
    B --> C[System extracts line items]
    C --> D[Match items to shopping list]
    D --> E{All items matched?}
    E -->|No| F[Flag discrepancies]
    E -->|Yes| G[Calculate total cost]
    F --> H[Manual reconciliation]
    H --> I[Add new products if needed]
    I --> G
    G --> J[Verify against expected costs]
    J --> K[Approve invoice]
    K --> L[Update actual ingredient costs]
    L --> M[Reset shopping list]
    M --> N[Generate expense record]
    N --> O[Update supplier analytics]
```

### 6.2 Supplier Expense Analytics Journey

**Journey**: Analyze supplier spending and performance

```mermaid
graph TD
    A[Access expense dashboard] --> B[Select time period]
    B --> C[View supplier expense breakdown]
    C --> D[Analyze cost trends]
    D --> E[Compare actual vs budgeted]
    E --> F[Identify cost variances]
    F --> G[Review supplier performance]
    G --> H[Generate expense reports]
    H --> I[Export for accounting]
    I --> J[Plan next period budget]
```

---

## 7. MISSING WORKFLOW STEPS IDENTIFIED

### 7.1 Critical Missing Steps

**Expense Tracking & Invoice Management:**
- Invoice submission interface
- Invoice-to-shopping-list matching algorithm
- Discrepancy resolution workflow
- New product addition during invoice processing
- Expense report generation
- Supplier performance analytics

**Production Management:**
- Production schedule integration
- Actual yield tracking interface
- Recipe adjustment based on production feedback
- Inventory status updates
- Goods receipt confirmation

**Cross-Functional:**
- Order status tracking
- Cost variance notifications
- Automated budget alerts
- Supplier contract management
- Multi-site expense consolidation

### 7.2 Data Model Extensions Required

**New Entities:**
```sql
-- Invoice Management
CREATE TABLE invoice (
  id UUID PRIMARY KEY,
  supplier_id UUID REFERENCES supplier(id),
  site_id UUID REFERENCES site(id),
  invoice_number TEXT NOT NULL,
  invoice_date DATE NOT NULL,
  total_amount NUMERIC(14,4) NOT NULL,
  status TEXT CHECK (status IN ('PENDING','APPROVED','PAID','DISPUTED')),
  submitted_by UUID,
  approved_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE invoice_line_item (
  id UUID PRIMARY KEY,
  invoice_id UUID REFERENCES invoice(id),
  ingredient_id UUID REFERENCES ingredient(id),
  quantity NUMERIC(14,4) NOT NULL,
  unit_cost NUMERIC(14,4) NOT NULL,
  total_cost NUMERIC(14,4) NOT NULL,
  shopping_list_item_id UUID REFERENCES shopping_list_item(id)
);

-- Expense Analytics
CREATE TABLE expense_record (
  id UUID PRIMARY KEY,
  site_id UUID REFERENCES site(id),
  supplier_id UUID REFERENCES supplier(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_spend NUMERIC(14,4) NOT NULL,
  budget_amount NUMERIC(14,4),
  variance_amount NUMERIC(14,4),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Production Tracking
CREATE TABLE production_batch (
  id UUID PRIMARY KEY,
  recipe_version_id UUID REFERENCES recipe_version(id),
  site_id UUID REFERENCES site(id),
  planned_quantity NUMERIC(14,4) NOT NULL,
  actual_quantity NUMERIC(14,4),
  actual_yield_percentage NUMERIC(5,2),
  production_date DATE NOT NULL,
  notes TEXT,
  created_by UUID
);
```

---

## 8. ENHANCED KPI TRACKING

### 8.1 Updated KPI Definitions

**Primary KPIs:**
- **Recipe Cost Tracking**: Monitor ingredient cost changes over time per recipe
- **Historical Gross Profit Management**: Compare recipe costs to sale prices to maintain target GP margins
- **Price Variance Analysis**: Track and alert on significant cost increases (≥15% threshold triggers re-approval)

**NEW Expense Tracking KPIs:**
- **Supplier Expense Tracking**: Track actual spending vs budgeted amounts by supplier
- **Cost Variance Analysis**: Compare planned vs actual ingredient costs
- **Supplier Performance Metrics**: On-time delivery, price stability, quality ratings
- **Expense Trend Analysis**: Monthly/quarterly/yearly expense patterns
- **Budget Adherence**: Actual spending vs allocated budgets by category/supplier

### 8.2 Expense Dashboard Requirements

**F&B Director Dashboard:**
- Multi-site expense overview
- Supplier spending breakdown
- Cost variance alerts
- Budget vs actual comparisons
- Expense trend charts
- Top suppliers by volume and cost

**Head Chef Dashboard:**
- Site-specific expense tracking
- Ingredient cost trends
- Recipe cost impact analysis
- Production efficiency metrics
- Budget utilization status

---

## 9. IMPLEMENTATION PRIORITY

### Phase 1: Core Expense Tracking
1. Invoice submission interface
2. Basic invoice-to-shopping-list matching
3. Expense record creation
4. Simple expense dashboard

### Phase 2: Advanced Analytics
1. Discrepancy resolution workflow
2. Supplier performance metrics
3. Budget tracking and alerts
4. Advanced reporting

### Phase 3: Production Integration
1. Production batch tracking
2. Actual yield recording
3. Recipe adjustment workflows
4. Inventory status updates

This comprehensive user journey mapping reveals the critical expense tracking workflow and identifies key missing steps that need to be implemented to achieve the complete professional recipe management system.
