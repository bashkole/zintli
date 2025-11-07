# Data Model: Cost Analysis & Reporting

## Entities

### SupplierPrice
- id (UUID)
- supplierId (UUID)
- productId (UUID)
- price (decimal >= 0)
- currency (string ISO)
- effectiveFrom (timestamp)
- effectiveTo (timestamp|null)
- tenantId (UUID)

### RecipeIngredient
- id (UUID)
- recipeId (UUID)
- productId (UUID)
- quantity (decimal > 0)
- unit (string)
- tenantId (UUID)

### RecipeCost
- id (UUID)
- recipeId (UUID)
- computedAt (timestamp)
- totalCost (decimal >= 0)
- currency (string)
- breakdown (jsonb)
- tenantId (UUID)

### SalesUpload
- id (UUID)
- uploadedBy (UUID)
- uploadedAt (timestamp)
- filename (string)
- status (enum: pending|processing|completed|failed)
- errorsReportUrl (string|null)
- tenantId (UUID)

### SalesRecord
- id (UUID)
- uploadId (UUID)
- recipeId (UUID)
- soldAt (date)
- quantity (decimal >= 0)
- revenue (decimal >= 0)
- tenantId (UUID)

### StockUpload
- id (UUID)
- uploadedBy (UUID)
- uploadedAt (timestamp)
- filename (string)
- status (enum: pending|processing|completed|failed)
- errorsReportUrl (string|null)
- tenantId (UUID)

### StockRecord
- id (UUID)
- uploadId (UUID)
- ingredientId (UUID)
- quantity (decimal >= 0)
- locationId (UUID)
- tenantId (UUID)

### CostReport
- id (UUID)
- periodStart (date)
- periodEnd (date)
- locationId (UUID|null)
- metrics (jsonb)
- generatedAt (timestamp)
- tenantId (UUID)

### PriceAlert
- id (UUID)
- productId (UUID)
- supplierId (UUID)
- changePercent (number)
- triggeredAt (timestamp)
- acknowledgedBy (UUID|null)
- tenantId (UUID)

## Constraints
- tenantId on all tables
- appropriate indexes for time-series queries (effectiveFrom, computedAt)
- foreign keys enforced


