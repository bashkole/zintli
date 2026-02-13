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
import { supplierRepository, locationRepository, productRepository } from '@/repositories';
import { prisma } from '@/config/database';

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
      if (description !== undefined) {
        const trimmed = description?.trim?.() ?? '';
        normalized.description = trimmed.length > 0 ? trimmed : null;
        const hasNotes =
          typeof normalized.notes === 'string' && normalized.notes.trim().length > 0;
        if (!hasNotes && trimmed.length > 0) {
          normalized.notes = trimmed;
        }
      }
    }

    if ('logoUri' in normalized) {
      const logoUri = normalized.logoUri as string | undefined;
      if (logoUri !== undefined) {
        const trimmed = logoUri?.trim?.() ?? '';
        normalized.logoUri = trimmed.length > 0 ? trimmed : null;
      }
    }

    return normalized;
  }

  // Supplier CRUD operations
  async createSupplier(organizationId: string, data: CreateSupplierDto): Promise<Supplier> {
    const supplierData = this.normalizeSupplierData(data, { preserveAccounts: true });

    // Create supplier via repository
    const supplier = await supplierRepository.create({
      name: supplierData.name as string,
      contactPerson: supplierData.contactPerson as string | null | undefined,
      email: supplierData.email as string | null | undefined,
      phone: supplierData.phone as string | null | undefined,
      address: supplierData.address as any,
      organizationId,
      isActive: supplierData.isActive as boolean | undefined ?? true,
      notes: supplierData.notes as string | null | undefined,
      description: supplierData.description as string | null | undefined,
      logoUri: supplierData.logoUri as string | null | undefined,
    });

    // Create accounts if provided (using Prisma directly for now - SupplierAccount repository not created yet)
    if (data.accounts && data.accounts.length > 0) {
      await Promise.all(
        data.accounts.map(account =>
          prisma.supplierAccount.create({
            data: {
              ...account,
              supplierId: supplier.id,
            },
          })
        )
      );

      // Reload supplier with accounts
      const supplierWithAccounts = await supplierRepository.findById(supplier.id);
      return this.mapSupplierResponse(supplierWithAccounts as Supplier);
    }

    return this.mapSupplierResponse(supplier as Supplier);
  }

  async getSuppliers(organizationId: string, query: SupplierQuery = {}): Promise<{ suppliers: Supplier[]; total: number }> {
    const { search, isActive, locationId, page = 1, limit = 10, sortBy = 'name', sortOrder = 'asc' } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    let where: any = {
      organizationId,
      // Default to only active suppliers unless explicitly requesting inactive
      isActive: isActive !== undefined ? isActive : true,
    };

    // Add search condition
    if (search) {
      const searchResults = await supplierRepository.search(search, organizationId, {
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      });
      const searchTotal = await supplierRepository.count({
        organizationId,
        isActive: isActive !== undefined ? isActive : true,
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { contactPerson: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      });

      // Filter by location if specified
      let filteredSuppliers = searchResults;
      if (locationId) {
        filteredSuppliers = searchResults.filter(supplier =>
          supplier.accounts?.some(account => account.locationId === locationId)
        );
      }

      return {
        suppliers: filteredSuppliers.map(supplier => this.mapSupplierResponse(supplier as Supplier)),
        total: searchTotal,
      };
    }

    // Add location filter
    if (locationId) {
      where.accounts = {
        some: {
          locationId,
        },
      };
    }

    console.log(`🔍 getSuppliers query:`, JSON.stringify(where, null, 2));
    
    // Use repository for query
    const [suppliers, total] = await Promise.all([
      supplierRepository.findMany(where, {
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      supplierRepository.count(where),
    ]);

    console.log(`🔍 Found ${suppliers.length} suppliers in database (total: ${total})`);
    if (suppliers.length > 0) {
      console.log(`🔍 First supplier:`, { id: suppliers[0].id, name: suppliers[0].name, isActive: suppliers[0].isActive });
    }

    return {
      suppliers: suppliers.map(supplier => this.mapSupplierResponse(supplier as Supplier)),
      total,
    };
  }

  async getSupplierById(id: string, organizationId: string): Promise<Supplier | null> {
    const supplier = await supplierRepository.findById(id);
    
    if (!supplier || supplier.organizationId !== organizationId) {
      return null;
    }

    // Get products (using Prisma directly for now - SupplierProduct repository not created yet)
    const supplierProducts = await prisma.supplierProduct.findMany({
      where: { supplierId: id },
      include: {
        product: true,
      },
    });

    const supplierWithProducts = {
      ...supplier,
      products: supplierProducts,
    };

    return this.mapSupplierResponse(supplierWithProducts as Supplier);
  }

  async updateSupplier(id: string, organizationId: string, data: UpdateSupplierDto): Promise<Supplier | null> {
    // Verify supplier exists and belongs to organization
    const existingSupplier = await supplierRepository.findById(id);
    if (!existingSupplier || existingSupplier.organizationId !== organizationId) {
      return null;
    }

    const supplierData = this.normalizeSupplierData(data);

    // Update supplier via repository
    const updatedSupplier = await supplierRepository.update(id, {
      name: supplierData.name as string | undefined,
      contactPerson: supplierData.contactPerson as string | null | undefined,
      email: supplierData.email as string | null | undefined,
      phone: supplierData.phone as string | null | undefined,
      address: supplierData.address as any,
      isActive: supplierData.isActive as boolean | undefined,
      notes: supplierData.notes as string | null | undefined,
      description: supplierData.description as string | null | undefined,
      logoUri: supplierData.logoUri as string | null | undefined,
    });

    return this.getSupplierById(id, organizationId);
  }

  async deleteSupplier(id: string, organizationId: string): Promise<boolean> {
    // Verify supplier exists and belongs to organization
    const existingSupplier = await supplierRepository.findById(id);
    if (!existingSupplier || existingSupplier.organizationId !== organizationId) {
      return false;
    }

    // Soft delete (deactivate) via repository
    await supplierRepository.deactivate(id);
    return true;
  }

  // Product CRUD operations
  async createProduct(organizationId: string, data: CreateProductDto): Promise<Product> {
    const product = await productRepository.create({
      name: data.name,
      description: data.description || null,
      category: data.category,
      sku: data.sku || null,
      unit: data.unit,
      organizationId,
      isActive: data.isActive !== undefined ? data.isActive : true,
    });

    return product as Product;
  }

  async getProducts(organizationId: string, query: ProductQuery = {}): Promise<{ products: Product[]; total: number }> {
    const { search, category, isActive, page = 1, limit = 10, sortBy = 'name', sortOrder = 'asc' } = query;
    const skip = (page - 1) * limit;

    let products: Product[];
    let total: number;

    if (search) {
      // Use repository search method
      products = await productRepository.search(search, organizationId, {
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      });
      total = await productRepository.count({
        organizationId,
        ...(isActive !== undefined && { isActive }),
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { sku: { contains: search, mode: 'insensitive' } },
        ],
      });
    } else {
      // Build where clause
      const where: any = {
        organizationId,
        ...(isActive !== undefined && { isActive }),
        ...(category && { category }),
      };

      [products, total] = await Promise.all([
        productRepository.findMany(where, {
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        productRepository.count(where),
      ]);
    }

    return { products: products as Product[], total };
  }

  async getProductById(id: string, organizationId: string): Promise<Product | null> {
    const product = await productRepository.findById(id);
    
    if (!product || product.organizationId !== organizationId) {
      return null;
    }

    return product as Product;
  }

  async updateProduct(id: string, organizationId: string, data: UpdateProductDto): Promise<Product | null> {
    // Verify product exists and belongs to organization
    const existingProduct = await productRepository.findById(id);
    if (!existingProduct || existingProduct.organizationId !== organizationId) {
      return null;
    }

    // Update product via repository
    const updatedProduct = await productRepository.update(id, {
      name: data.name,
      description: data.description !== undefined ? data.description : undefined,
      category: data.category,
      sku: data.sku !== undefined ? data.sku : undefined,
      unit: data.unit,
      isActive: data.isActive !== undefined ? data.isActive : undefined,
    });

    return updatedProduct as Product;
  }

  async deleteProduct(id: string, organizationId: string): Promise<boolean> {
    // Verify product exists and belongs to organization
    const existingProduct = await productRepository.findById(id);
    if (!existingProduct || existingProduct.organizationId !== organizationId) {
      return false;
    }

    // Soft delete (deactivate) via repository
    await productRepository.deactivate(id);
    return true;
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

  private mapSupplierResponse<T extends Supplier | null>(supplier: T): T {
    if (!supplier) {
      return supplier;
    }

    const description =
      supplier.description && supplier.description.trim().length > 0
        ? supplier.description
        : supplier.notes ?? null;

    const mapped = {
      ...supplier,
      description,
      logoUri: supplier.logoUri ?? null
    } as Supplier;

    return mapped as T;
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
      where: {
        isActive: true,
        supplier: {
          organizationId,
          isActive: true,
        },
        location: {
          organizationId,
          isActive: true,
        },
      },
      include: {
        supplier: true,
        location: true,
      },
    });
  }

  async createSupplierAccount(data: any, organizationId: string): Promise<SupplierAccount> {
    const supplierId = data.supplierId ?? data.supplier_id;
    const locationId = data.locationId ?? data.location_id;

    if (!supplierId) {
      throw new Error('Supplier ID is required');
    }

    if (!locationId) {
      throw new Error('Location ID is required');
    }

    // Verify supplier and location using repositories
    const [supplier, location] = await Promise.all([
      supplierRepository.findById(supplierId),
      locationRepository.findById(locationId),
    ]);

    if (!supplier || supplier.organizationId !== organizationId || !supplier.isActive) {
      throw new Error('Supplier not found or unauthorized');
    }

    if (!location || location.organizationId !== organizationId || !location.isActive) {
      throw new Error('Location not found or unauthorized');
    }

    const encoding = data.barcodeEncoding ?? data.barcode_encoding ?? 'CODE128';
    const validEncoding = ['EAN13', 'EAN8', 'CODE128'].includes(String(encoding)) ? String(encoding) : 'CODE128';

    return await prisma.supplierAccount.create({
      data: {
        supplierId,
        locationId,
        accountNumber: data.accountNumber ?? data.account_number ?? null,
        barcodeEncoding: validEncoding,
        creditTerms: data.creditTerms ?? data.credit_terms ?? null,
        isActive: data.isActive ?? true,
      },
      include: {
        supplier: true,
        location: true,
      },
    });
  }

  async deleteSupplierAccount(accountId: string, organizationId: string): Promise<void> {
    const account = await prisma.supplierAccount.findFirst({
      where: {
        id: accountId,
        supplier: {
          organizationId,
        },
        location: {
          organizationId,
        },
      },
    });

    if (!account) {
      throw new Error('Supplier account not found or unauthorized');
    }

    await prisma.supplierAccount.delete({
      where: { id: accountId },
    });
  }
}
