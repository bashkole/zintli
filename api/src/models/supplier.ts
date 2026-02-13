import { z } from 'zod';

// Enums
export enum OrderStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  ORDERED = 'ORDERED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export enum DeliveryStatus {
  PENDING = 'PENDING',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  PARTIALLY_DELIVERED = 'PARTIALLY_DELIVERED',
  CANCELLED = 'CANCELLED'
}

export enum InvoiceStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED'
}

export enum PriceChangeType {
  INCREASE = 'INCREASE',
  DECREASE = 'DECREASE',
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT'
}

// Base interfaces
export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: any;
  organizationId: string;
  isActive: boolean;
  notes?: string;
  description?: string;
  logoUri?: string;
  createdAt: Date;
  updatedAt: Date;
  accounts?: SupplierAccount[];
  products?: SupplierProduct[];
  orders?: Order[];
  deliveries?: Delivery[];
  invoices?: Invoice[];
  priceChanges?: PriceChange[];
  performanceMetrics?: PerformanceMetric[];
}

export type BarcodeEncoding = 'EAN13' | 'EAN8' | 'CODE128';

export interface SupplierAccount {
  id: string;
  supplierId: string;
  locationId: string;
  accountNumber?: string;
  barcodeEncoding?: BarcodeEncoding | string | null;
  creditTerms?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  supplier?: Supplier;
  location?: any; // Location type from location model
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  sku?: string;
  unit?: string;
  organizationId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  supplierProducts?: SupplierProduct[];
  orderLines?: OrderLine[];
  deliveryLines?: DeliveryLine[];
}

export interface SupplierProduct {
  id: string;
  supplierId: string;
  productId: string;
  supplierSku?: string;
  price: number;
  unit: string;
  quantity: number;
  unitPrice: number;
  isAvailable: boolean;
  lastUpdated: Date;
  createdAt: Date;
  supplier?: Supplier;
  product?: Product;
}

export interface Order {
  id: string;
  orderNumber: string;
  supplierId: string;
  locationId: string;
  status: OrderStatus;
  totalAmount: number;
  notes?: string;
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: Date;
  expectedDate?: Date;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  supplier?: Supplier;
  location?: any; // Location type
  orderLines?: OrderLine[];
  deliveries?: Delivery[];
}

export interface OrderLine {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  order?: Order;
  product?: Product;
}

export interface Delivery {
  id: string;
  deliveryNumber: string;
  orderId?: string;
  supplierId: string;
  locationId: string;
  status: DeliveryStatus;
  deliveredAt?: Date;
  receivedBy?: string;
  notes?: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  order?: Order;
  supplier?: Supplier;
  location?: any; // Location type
  deliveryLines?: DeliveryLine[];
  invoices?: Invoice[];
}

export interface DeliveryLine {
  id: string;
  deliveryId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  delivery?: Delivery;
  product?: Product;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  deliveryId?: string;
  locationId: string;
  status: InvoiceStatus;
  totalAmount: number;
  dueDate?: Date;
  paidAt?: Date;
  notes?: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  supplier?: Supplier;
  delivery?: Delivery;
  location?: any; // Location type
  creditNotes?: CreditNote[];
}

export interface CreditNote {
  id: string;
  creditNumber: string;
  invoiceId: string;
  amount: number;
  reason: string;
  notes?: string;
  organizationId: string;
  createdAt: Date;
  invoice?: Invoice;
}

export interface PriceChange {
  id: string;
  supplierId: string;
  productId: string;
  oldPrice: number;
  newPrice: number;
  changeType: PriceChangeType;
  effectiveDate: Date;
  reason?: string;
  approvedBy?: string;
  approvedAt?: Date;
  organizationId: string;
  createdAt: Date;
  supplier?: Supplier;
  product?: Product;
}

export interface PerformanceMetric {
  id: string;
  supplierId: string;
  locationId: string;
  period: string;
  deliveryTime?: number;
  qualityScore?: number;
  reliability?: number;
  totalOrders: number;
  onTimeOrders: number;
  organizationId: string;
  createdAt: Date;
  supplier?: Supplier;
  location?: any; // Location type
}

// Create/Update DTOs
export interface CreateSupplierDto {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: any;
  notes?: string;
  description?: string;
  logoUri?: string;
  accounts?: Omit<SupplierAccount, 'id' | 'supplierId' | 'createdAt' | 'updatedAt'>[];
}

export interface UpdateSupplierDto {
  name?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: any;
  isActive?: boolean;
  notes?: string;
  description?: string;
  logoUri?: string;
  accounts?: Omit<SupplierAccount, 'id' | 'supplierId' | 'createdAt' | 'updatedAt'>[];
}

export interface CreateProductDto {
  name: string;
  description?: string;
  category: string;
  sku?: string;
  unit?: string;
}

export interface UpdateProductDto {
  name?: string;
  description?: string;
  category?: string;
  sku?: string;
  unit?: string;
  isActive?: boolean;
}

export interface CreateOrderDto {
  supplierId: string;
  locationId: string;
  notes?: string;
  expectedDate?: Date;
  orderLines: Omit<OrderLine, 'id' | 'orderId' | 'totalPrice'>[];
}

export interface UpdateOrderDto {
  status?: OrderStatus;
  notes?: string;
  expectedDate?: Date;
  orderLines?: Omit<OrderLine, 'id' | 'orderId' | 'totalPrice'>[];
}

export interface CreateDeliveryDto {
  orderId?: string;
  supplierId: string;
  locationId: string;
  notes?: string;
  deliveryLines: Omit<DeliveryLine, 'id' | 'deliveryId' | 'totalPrice'>[];
}

export interface CreateInvoiceDto {
  supplierId: string;
  deliveryId?: string;
  locationId: string;
  totalAmount: number;
  dueDate?: Date;
  notes?: string;
}

export interface CreatePriceChangeDto {
  supplierId: string;
  productId: string;
  newPrice: number;
  changeType: PriceChangeType;
  effectiveDate: Date;
  reason?: string;
}

// Validation schemas
export const createSupplierSchema = z.object({
  name: z.string().min(1, 'Supplier name is required'),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.any().optional(),
  notes: z.string().optional(),
  description: z.string().optional(),
  logoUri: z.string().url().optional(),
  accounts: z.array(z.object({
    locationId: z.string().uuid(),
    accountNumber: z.string().optional(),
    creditTerms: z.string().optional(),
    isActive: z.boolean().default(true)
  })).optional()
});

export const updateSupplierSchema = z.object({
  name: z.string().min(1).optional(),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.any().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
  description: z.string().optional(),
  logoUri: z.string().url().optional(),
  accounts: z.array(z.object({
    locationId: z.string().uuid(),
    accountNumber: z.string().optional(),
    creditTerms: z.string().optional(),
    isActive: z.boolean().default(true)
  })).optional()
});

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  sku: z.string().optional(),
  unit: z.string().optional()
});

export const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  category: z.string().min(1).optional(),
  sku: z.string().optional(),
  unit: z.string().optional(),
  isActive: z.boolean().optional()
});

export const createOrderSchema = z.object({
  supplierId: z.string().uuid('Invalid supplier ID'),
  locationId: z.string().uuid('Invalid location ID'),
  notes: z.string().optional(),
  expectedDate: z.string().datetime().optional(),
  orderLines: z.array(z.object({
    productId: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be positive'),
    unitPrice: z.number().positive('Unit price must be positive'),
    notes: z.string().optional()
  })).min(1, 'At least one order line is required')
});

export const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  notes: z.string().optional(),
  expectedDate: z.string().datetime().optional(),
  orderLines: z.array(z.object({
    productId: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be positive'),
    unitPrice: z.number().positive('Unit price must be positive'),
    notes: z.string().optional()
  })).optional()
});

export const createDeliverySchema = z.object({
  orderId: z.string().uuid().optional(),
  supplierId: z.string().uuid('Invalid supplier ID'),
  locationId: z.string().uuid('Invalid location ID'),
  notes: z.string().optional(),
  deliveryLines: z.array(z.object({
    productId: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be positive'),
    unitPrice: z.number().positive('Unit price must be positive'),
    notes: z.string().optional()
  })).min(1, 'At least one delivery line is required')
});

export const createInvoiceSchema = z.object({
  supplierId: z.string().uuid('Invalid supplier ID'),
  deliveryId: z.string().uuid().optional(),
  locationId: z.string().uuid('Invalid location ID'),
  totalAmount: z.number().positive('Total amount must be positive'),
  dueDate: z.string().datetime().optional(),
  notes: z.string().optional()
});

export const createPriceChangeSchema = z.object({
  supplierId: z.string().uuid('Invalid supplier ID'),
  productId: z.string().uuid('Invalid product ID'),
  newPrice: z.number().positive('New price must be positive'),
  changeType: z.nativeEnum(PriceChangeType),
  effectiveDate: z.string().datetime(),
  reason: z.string().optional()
});

// Query interfaces
export interface SupplierQuery {
  search?: string;
  isActive?: boolean;
  locationId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductQuery {
  search?: string;
  category?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'category' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface OrderQuery {
  supplierId?: string;
  locationId?: string;
  status?: OrderStatus;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  sortBy?: 'orderNumber' | 'createdAt' | 'expectedDate';
  sortOrder?: 'asc' | 'desc';
}

export interface DeliveryQuery {
  supplierId?: string;
  locationId?: string;
  status?: DeliveryStatus;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  sortBy?: 'deliveryNumber' | 'createdAt' | 'deliveredAt';
  sortOrder?: 'asc' | 'desc';
}

export interface InvoiceQuery {
  supplierId?: string;
  locationId?: string;
  status?: InvoiceStatus;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  sortBy?: 'invoiceNumber' | 'createdAt' | 'dueDate';
  sortOrder?: 'asc' | 'desc';
}

export interface PerformanceQuery {
  supplierId?: string;
  locationId?: string;
  period?: string;
  page?: number;
  limit?: number;
  sortBy?: 'deliveryTime' | 'qualityScore' | 'reliability';
  sortOrder?: 'asc' | 'desc';
}
