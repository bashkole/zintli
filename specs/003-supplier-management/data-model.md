# Data Model: Supplier Management

## Entities

### Supplier
- id (UUID)
- name (string, required, unique per tenant)
- status (enum: active|inactive, default active)
- contactName (string)
- phone (string)
- email (string)
- address (string)
- certifications (string[])
- notes (text)
- createdAt (timestamp)
- updatedAt (timestamp)
- tenantId (UUID)

Relations:
- products: Product[]
- orders: Order[]
- performanceMetrics: PerformanceMetric[]

Validation:
- email format; name required; status controlled

### Product
- id (UUID)
- supplierId (UUID, FK Supplier)
- sku (string)
- name (string, required)
- unit (string, e.g., kg, each)
- currentPrice (decimal, >=0)
- currency (string, ISO)
- active (boolean, default true)
- tenantId (UUID)
- createdAt, updatedAt

### Order
- id (UUID)
- supplierId (UUID)
- status (enum: draft|submitted|confirmed|in_transit|delivered|cancelled)
- expectedDeliveryDate (date)
- notes (text)
- tenantId (UUID)
- createdAt, updatedAt

Relations:
- lines: OrderLine[]
- deliveries: Delivery[]
- invoices: Invoice[]

Rules:
- Editing allowed before delivered/cancelled; history captured in audit

### OrderLine
- id (UUID)
- orderId (UUID)
- productId (UUID)
- quantity (decimal > 0)
- unitPriceSnapshot (decimal >= 0)
- currency (string)
- tenantId (UUID)

### Delivery
- id (UUID)
- orderId (UUID)
- deliveredAt (timestamp)
- notes (text)
- tenantId (UUID)

### DeliveryLine
- id (UUID)
- deliveryId (UUID)
- orderLineId (UUID)
- receivedQty (decimal >= 0)
- discrepancyNote (text)
- tenantId (UUID)

### Invoice
- id (UUID)
- supplierId (UUID)
- orderId (UUID, nullable)
- invoiceNumber (string, unique per supplier)
- invoiceDate (date)
- total (decimal >= 0)
- currency (string)
- status (enum: pending|matched|paid|disputed)
- tenantId (UUID)

### PriceChange
- id (UUID)
- productId (UUID)
- previousPrice (decimal)
- newPrice (decimal)
- effectiveFrom (date)
- effectiveTo (date|null)
- reason (string)
- tenantId (UUID)

### Credit
- id (UUID)
- supplierId (UUID)
- amount (decimal >= 0)
- currency (string)
- reason (string)
- appliedInvoiceId (UUID|null)
- tenantId (UUID)

### PerformanceMetric
- id (UUID)
- supplierId (UUID)
- periodStart (date)
- periodEnd (date)
- avgDeliveryDays (number)
- onTimeRate (percentage 0-1)
- qualityScore (number 0-100)
- reliabilityScore (number 0-100)
- tenantId (UUID)

## State Transitions

Order.status:
- draft → submitted → confirmed → in_transit → delivered
- Any non-final → cancelled

Invoice.status:
- pending → matched → paid
- pending → disputed (manual)

## Constraints
- All entities scoped by tenantId (multi-location governance)
- Audit log on all writes (actor, timestamp, diff)
- Referential integrity enforced on FKs


