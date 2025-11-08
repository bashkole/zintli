import { PrismaClient } from '@prisma/client';
import { 
  Supplier, 
  SupplierAccount, 
  Product, 
  SupplierProduct, 
  Order, 
  OrderLine, 
  Delivery, 
  DeliveryLine, 
  Invoice, 
  CreditNote, 
  PriceChange, 
  PerformanceMetric,
  CreateSupplierDto,
  UpdateSupplierDto,
  CreateProductDto,
  UpdateProductDto,
  CreateOrderDto,
  UpdateOrderDto,
  CreateDeliveryDto,
  CreateInvoiceDto,
  CreatePriceChangeDto,
  SupplierQuery,
  ProductQuery,
  OrderQuery,
  DeliveryQuery,
  InvoiceQuery,
  PerformanceQuery,
  OrderStatus,
  DeliveryStatus,
  InvoiceStatus
} from '../models/supplier';

const prisma = new PrismaClient();

export class SupplierService {
  private normalizeSupplierData(
    data: CreateSupplierDto | UpdateSupplierDto,
    options: { preserveAccounts?: boolean } = {}
  ): Record<string, unknown> {
    const { preserveAccounts = false } = options;
    const normalized: Record<string, unknown> = { ...data };

    if (!preserveAccounts) {
      delete normalized.accounts;
    }

    if ('description' in normalized) {
      const description = normalized.description as string | undefined;
      delete normalized.description;
      if (description !== undefined) {
        const trimmed = description?.trim?.() ?? '';
        normalized.notes =
          normalized.notes !== undefined
            ? normalized.notes
            : trimmed.length > 0
              ? trimmed
              : '';
      }
    }

    if ('logoUri' in normalized) {
      // TODO: Persist logoUri once the suppliers table includes a dedicated column.
      delete normalized.logoUri;
    }

    return normalized;
  }

  // Supplier CRUD operations
  async createSupplier(organizationId: string, data: CreateSupplierDto): Promise<Supplier> {
    const supplierData = this.normalizeSupplierData(data, { preserveAccounts: true });

    const supplier = await prisma.supplier.create({
      data: {
        ...(supplierData as CreateSupplierDto),
        organizationId,
        accounts: data.accounts ? {
          create: data.accounts.map(account => ({
            ...account,
            supplierId: undefined // Will be set by Prisma
          }))
        } : undefined
      },
      include: {
        accounts: {
          include: {
            location: true
          }
        }
      }
    });

    return supplier as Supplier;
  }

  async getSuppliers(organizationId: string, query: SupplierQuery = {}): Promise<{ suppliers: Supplier[]; total: number }> {
    const { search, isActive, locationId, page = 1, limit = 10, sortBy = 'name', sortOrder = 'asc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      // Default to only active suppliers unless explicitly requesting inactive
      isActive: isActive !== undefined ? isActive : true,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { contactPerson: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ]
      }),
      ...(locationId && {
        accounts: {
          some: {
            locationId
          }
        }
      })
    };

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.supplier.count({ where })
    ]);

    return { suppliers: suppliers as Supplier[], total };
  }

  async getSupplierById(id: string, organizationId: string): Promise<Supplier | null> {
    const supplier = await prisma.supplier.findFirst({
      where: { id, organizationId },
      include: {
        accounts: {
          include: {
            location: true
          }
        },
        products: {
          include: {
            product: true
          }
        }
      }
    });

    return supplier as Supplier | null;
  }

  async updateSupplier(id: string, organizationId: string, data: UpdateSupplierDto): Promise<Supplier | null> {
    const supplierData = this.normalizeSupplierData(data);

    const supplier = await prisma.supplier.updateMany({
      where: { id, organizationId },
      data: supplierData
    });

    if (supplier.count === 0) return null;

    return this.getSupplierById(id, organizationId);
  }

  async deleteSupplier(id: string, organizationId: string): Promise<boolean> {
    const result = await prisma.supplier.updateMany({
      where: { id, organizationId },
      data: { isActive: false }
    });

    return result.count > 0;
  }

  // Product CRUD operations
  async createProduct(organizationId: string, data: CreateProductDto): Promise<Product> {
    const product = await prisma.product.create({
      data: {
        ...data,
        organizationId
      }
    });

    return product as Product;
  }

  async getProducts(organizationId: string, query: ProductQuery = {}): Promise<{ products: Product[]; total: number }> {
    const { search, category, isActive, page = 1, limit = 10, sortBy = 'name', sortOrder = 'asc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      ...(isActive !== undefined && { isActive }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { sku: { contains: search, mode: 'insensitive' } }
        ]
      }),
      ...(category && { category })
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.product.count({ where })
    ]);

    return { products: products as Product[], total };
  }

  async getProductById(id: string, organizationId: string): Promise<Product | null> {
    const product = await prisma.product.findFirst({
      where: { id, organizationId },
      include: {
        supplierProducts: {
          include: {
            supplier: true
          }
        }
      }
    });

    return product as Product | null;
  }

  async updateProduct(id: string, organizationId: string, data: UpdateProductDto): Promise<Product | null> {
    const product = await prisma.product.updateMany({
      where: { id, organizationId },
      data
    });

    if (product.count === 0) return null;

    return this.getProductById(id, organizationId);
  }

  async deleteProduct(id: string, organizationId: string): Promise<boolean> {
    const result = await prisma.product.updateMany({
      where: { id, organizationId },
      data: { isActive: false }
    });

    return result.count > 0;
  }

  // Order management
  async createOrder(organizationId: string, requestedBy: string, data: CreateOrderDto): Promise<Order> {
    const orderNumber = await this.generateOrderNumber(organizationId);
    
    // Calculate total amount
    const totalAmount = data.orderLines.reduce((sum, line) => {
      return sum + (line.quantity * line.unitPrice);
    }, 0);

    const order = await prisma.order.create({
      data: {
        ...data,
        orderNumber,
        totalAmount,
        organizationId,
        requestedBy,
        orderLines: {
          create: data.orderLines.map(line => ({
            ...line,
            totalPrice: line.quantity * line.unitPrice
          }))
        }
      },
      include: {
        supplier: true,
        location: true,
        orderLines: {
          include: {
            product: true
          }
        }
      }
    });

    return order as Order;
  }

  async getOrders(organizationId: string, query: OrderQuery = {}): Promise<{ orders: Order[]; total: number }> {
    const { supplierId, locationId, status, dateFrom, dateTo, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      ...(supplierId && { supplierId }),
      ...(locationId && { locationId }),
      ...(status && { status }),
      ...(dateFrom && dateTo && {
        createdAt: {
          gte: dateFrom,
          lte: dateTo
        }
      })
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          supplier: true,
          location: true,
          orderLines: {
            include: {
              product: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.order.count({ where })
    ]);

    return { orders: orders as Order[], total };
  }

  async getOrderById(id: string, organizationId: string): Promise<Order | null> {
    const order = await prisma.order.findFirst({
      where: { id, organizationId },
      include: {
        supplier: true,
        location: true,
        orderLines: {
          include: {
            product: true
          }
        },
        deliveries: true
      }
    });

    return order as Order | null;
  }

  async updateOrderStatus(id: string, organizationId: string, status: OrderStatus, approvedBy?: string): Promise<Order | null> {
    const updateData: any = { status };
    if (status === OrderStatus.APPROVED && approvedBy) {
      updateData.approvedBy = approvedBy;
      updateData.approvedAt = new Date();
    }

    const order = await prisma.order.updateMany({
      where: { id, organizationId },
      data: updateData
    });

    if (order.count === 0) return null;

    return this.getOrderById(id, organizationId);
  }

  // Delivery management
  async createDelivery(organizationId: string, data: CreateDeliveryDto): Promise<Delivery> {
    const deliveryNumber = await this.generateDeliveryNumber(organizationId);
    
    // Calculate total amount
    const totalAmount = data.deliveryLines.reduce((sum, line) => {
      return sum + (line.quantity * line.unitPrice);
    }, 0);

    const delivery = await prisma.delivery.create({
      data: {
        ...data,
        deliveryNumber,
        organizationId,
        deliveryLines: {
          create: data.deliveryLines.map(line => ({
            ...line,
            totalPrice: line.quantity * line.unitPrice
          }))
        }
      },
      include: {
        supplier: true,
        location: true,
        order: true,
        deliveryLines: {
          include: {
            product: true
          }
        }
      }
    });

    return delivery as Delivery;
  }

  async getDeliveries(organizationId: string, query: DeliveryQuery = {}): Promise<{ deliveries: Delivery[]; total: number }> {
    const { supplierId, locationId, status, dateFrom, dateTo, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      ...(supplierId && { supplierId }),
      ...(locationId && { locationId }),
      ...(status && { status }),
      ...(dateFrom && dateTo && {
        createdAt: {
          gte: dateFrom,
          lte: dateTo
        }
      })
    };

    const [deliveries, total] = await Promise.all([
      prisma.delivery.findMany({
        where,
        include: {
          supplier: true,
          location: true,
          order: true,
          deliveryLines: {
            include: {
              product: true
            }
          }
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.delivery.count({ where })
    ]);

    return { deliveries: deliveries as Delivery[], total };
  }

  async updateDeliveryStatus(id: string, organizationId: string, status: DeliveryStatus, receivedBy?: string): Promise<Delivery | null> {
    const updateData: any = { status };
    if (status === DeliveryStatus.DELIVERED) {
      updateData.deliveredAt = new Date();
      if (receivedBy) {
        updateData.receivedBy = receivedBy;
      }
    }

    const delivery = await prisma.delivery.updateMany({
      where: { id, organizationId },
      data: updateData
    });

    if (delivery.count === 0) return null;

    return this.getDeliveryById(id, organizationId);
  }

  async getDeliveryById(id: string, organizationId: string): Promise<Delivery | null> {
    const delivery = await prisma.delivery.findFirst({
      where: { id, organizationId },
      include: {
        supplier: true,
        location: true,
        order: true,
        deliveryLines: {
          include: {
            product: true
          }
        },
        invoices: true
      }
    });

    return delivery as Delivery | null;
  }

  // Invoice management
  async createInvoice(organizationId: string, data: CreateInvoiceDto): Promise<Invoice> {
    const invoiceNumber = await this.generateInvoiceNumber(organizationId);

    const invoice = await prisma.invoice.create({
      data: {
        ...data,
        invoiceNumber,
        organizationId
      },
      include: {
        supplier: true,
        location: true,
        delivery: true
      }
    });

    return invoice as Invoice;
  }

  async getInvoices(organizationId: string, query: InvoiceQuery = {}): Promise<{ invoices: Invoice[]; total: number }> {
    const { supplierId, locationId, status, dateFrom, dateTo, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      ...(supplierId && { supplierId }),
      ...(locationId && { locationId }),
      ...(status && { status }),
      ...(dateFrom && dateTo && {
        createdAt: {
          gte: dateFrom,
          lte: dateTo
        }
      })
    };

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          supplier: true,
          location: true,
          delivery: true,
          creditNotes: true
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.invoice.count({ where })
    ]);

    return { invoices: invoices as Invoice[], total };
  }

  async updateInvoiceStatus(id: string, organizationId: string, status: InvoiceStatus): Promise<Invoice | null> {
    const updateData: any = { status };
    if (status === InvoiceStatus.PAID) {
      updateData.paidAt = new Date();
    }

    const invoice = await prisma.invoice.updateMany({
      where: { id, organizationId },
      data: updateData
    });

    if (invoice.count === 0) return null;

    return this.getInvoiceById(id, organizationId);
  }

  async getInvoiceById(id: string, organizationId: string): Promise<Invoice | null> {
    const invoice = await prisma.invoice.findFirst({
      where: { id, organizationId },
      include: {
        supplier: true,
        location: true,
        delivery: true,
        creditNotes: true
      }
    });

    return invoice as Invoice | null;
  }

  // Price change management
  async createPriceChange(organizationId: string, data: CreatePriceChangeDto): Promise<PriceChange> {
    // Get current price
    const supplierProduct = await prisma.supplierProduct.findFirst({
      where: {
        supplierId: data.supplierId,
        productId: data.productId
      }
    });

    if (!supplierProduct) {
      throw new Error('Supplier product not found');
    }

    const priceChange = await prisma.priceChange.create({
      data: {
        ...data,
        oldPrice: supplierProduct.price,
        organizationId
      },
      include: {
        supplier: true,
        product: true
      }
    });

    // Update supplier product price
    await prisma.supplierProduct.update({
      where: {
        id: supplierProduct.id
      },
      data: {
        price: data.newPrice,
        lastUpdated: new Date()
      }
    });

    return priceChange as PriceChange;
  }

  // Performance metrics
  async calculatePerformanceMetrics(organizationId: string, supplierId: string, locationId: string, period: string): Promise<PerformanceMetric> {
    const startDate = new Date(period);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    // Get orders for the period
    const orders = await prisma.order.findMany({
      where: {
        organizationId,
        supplierId,
        locationId,
        createdAt: {
          gte: startDate,
          lt: endDate
        },
        status: OrderStatus.DELIVERED
      },
      include: {
        deliveries: true
      }
    });

    const totalOrders = orders.length;
    const onTimeOrders = orders.filter(order => {
      if (!order.expectedDate) return false;
      const delivery = order.deliveries.find(d => d.status === DeliveryStatus.DELIVERED);
      if (!delivery || !delivery.deliveredAt) return false;
      return delivery.deliveredAt <= order.expectedDate;
    }).length;

    const deliveryTime = orders.reduce((sum, order) => {
      const delivery = order.deliveries.find(d => d.status === DeliveryStatus.DELIVERED);
      if (!delivery || !delivery.deliveredAt) return sum;
      const days = Math.ceil((delivery.deliveredAt.getTime() - order.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      return sum + days;
    }, 0) / totalOrders;

    const reliability = totalOrders > 0 ? (onTimeOrders / totalOrders) * 100 : 0;

    const performanceMetric = await prisma.performanceMetric.upsert({
      where: {
        supplierId_locationId_period: {
          supplierId,
          locationId,
          period
        }
      },
      update: {
        deliveryTime,
        reliability,
        totalOrders,
        onTimeOrders
      },
      create: {
        supplierId,
        locationId,
        period,
        deliveryTime,
        reliability,
        totalOrders,
        onTimeOrders,
        organizationId
      },
      include: {
        supplier: true,
        location: true
      }
    });

    return performanceMetric as PerformanceMetric;
  }

  async getPerformanceMetrics(organizationId: string, query: PerformanceQuery = {}): Promise<{ metrics: PerformanceMetric[]; total: number }> {
    const { supplierId, locationId, period, page = 1, limit = 10, sortBy = 'reliability', sortOrder = 'desc' } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organizationId,
      ...(supplierId && { supplierId }),
      ...(locationId && { locationId }),
      ...(period && { period })
    };

    const [metrics, total] = await Promise.all([
      prisma.performanceMetric.findMany({
        where,
        include: {
          supplier: true,
          location: true
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit
      }),
      prisma.performanceMetric.count({ where })
    ]);

    return { metrics: metrics as PerformanceMetric[], total };
  }

  // Helper methods
  private async generateOrderNumber(organizationId: string): Promise<string> {
    const count = await prisma.order.count({
      where: { organizationId }
    });
    return `ORD-${String(count + 1).padStart(6, '0')}`;
  }

  private async generateDeliveryNumber(organizationId: string): Promise<string> {
    const count = await prisma.delivery.count({
      where: { organizationId }
    });
    return `DEL-${String(count + 1).padStart(6, '0')}`;
  }

  private async generateInvoiceNumber(organizationId: string): Promise<string> {
    const count = await prisma.invoice.count({
      where: { organizationId }
    });
    return `INV-${String(count + 1).padStart(6, '0')}`;
  }

  // Supplier account methods
  async getSupplierAccounts(organizationId: string): Promise<SupplierAccount[]> {
    return await prisma.supplierAccount.findMany({
      where: { organizationId },
      include: {
        supplier: true,
        location: true,
      },
    });
  }

  async createSupplierAccount(data: any, organizationId: string): Promise<SupplierAccount> {
    return await prisma.supplierAccount.create({
      data: {
        ...data,
        organizationId,
      },
      include: {
        supplier: true,
        location: true,
      },
    });
  }
}
