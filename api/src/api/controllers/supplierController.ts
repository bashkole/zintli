import { Request, Response } from 'express';
import { prisma } from '@/config/database';
import { SupplierService } from '../../services/supplierService';
import { 
  createSupplierSchema, 
  updateSupplierSchema, 
  createProductSchema, 
  updateProductSchema,
  createOrderSchema,
  updateOrderSchema,
  createDeliverySchema,
  createInvoiceSchema,
  createPriceChangeSchema
} from '../../models/supplier';

const supplierService = new SupplierService();

export class SupplierController {
  // Helper method to get organizationId (same pattern as recipes controller)
  private async getOrganizationId(req: Request): Promise<string | null> {
    const userId = (req as any).user?.userId;
    if (!userId) {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    });
    return user?.organizationId || null;
  }

  // Supplier endpoints
  async createSupplier(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const payload = {
        ...req.body,
        logoUri: req.body.logoUri ?? req.body.logo_uri ?? undefined,
      };

      const validatedData = createSupplierSchema.parse(payload);

      const supplier = await supplierService.createSupplier(organizationId, validatedData);
      
      res.status(201).json({
        success: true,
        data: supplier
      });
    } catch (error) {
      console.error('Error creating supplier:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create supplier'
      });
    }
  }

  async getSuppliers(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        search: req.query.search as string,
        isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
        locationId: req.query.locationId as string,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getSuppliers(organizationId, query);
      
      console.log(`📦 getSuppliers: organizationId=${organizationId}, found ${result.suppliers.length} suppliers, total=${result.total}`);
      console.log(`📦 Query params:`, query);
      
      const response = {
        success: true,
        data: result.suppliers,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      };
      
      console.log(`📦 Response structure:`, {
        success: response.success,
        dataLength: response.data.length,
        pagination: response.pagination
      });
      
      res.json(response);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch suppliers'
      });
    }
  }

  async getSupplierById(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const supplier = await supplierService.getSupplierById(id, organizationId);
      
      if (!supplier) {
        return res.status(404).json({
          success: false,
          error: 'Supplier not found'
        });
      }

      res.json({
        success: true,
        data: supplier
      });
    } catch (error) {
      console.error('Error fetching supplier:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch supplier'
      });
    }
  }

  async updateSupplier(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const payload = {
        ...req.body,
        logoUri: req.body.logoUri ?? req.body.logo_uri ?? undefined,
      };

      const validatedData = updateSupplierSchema.parse(payload);

      const supplier = await supplierService.updateSupplier(id, organizationId, validatedData);
      
      if (!supplier) {
        return res.status(404).json({
          success: false,
          error: 'Supplier not found'
        });
      }

      res.json({
        success: true,
        data: supplier
      });
    } catch (error) {
      console.error('Error updating supplier:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update supplier'
      });
    }
  }

  async deleteSupplier(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const success = await supplierService.deleteSupplier(id, organizationId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          error: 'Supplier not found'
        });
      }

      res.json({
        success: true,
        message: 'Supplier deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting supplier:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete supplier'
      });
    }
  }

  // Product endpoints
  async createProduct(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const validatedData = createProductSchema.parse(req.body);
      const product = await supplierService.createProduct(organizationId, validatedData);
      
      res.status(201).json({
        success: true,
        data: product
      });
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create product'
      });
    }
  }

  async getProducts(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        search: req.query.search as string,
        category: req.query.category as string,
        isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getProducts(organizationId, query);
      
      res.json({
        success: true,
        data: result.products,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      });
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch products'
      });
    }
  }

  async getProductById(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const product = await supplierService.getProductById(id, organizationId);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }

      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch product'
      });
    }
  }

  async updateProduct(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const validatedData = updateProductSchema.parse(req.body);
      const product = await supplierService.updateProduct(id, organizationId, validatedData);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }

      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update product'
      });
    }
  }

  async deleteProduct(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const success = await supplierService.deleteProduct(id, organizationId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }

      res.json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete product'
      });
    }
  }

  // Order endpoints
  async createOrder(req: Request, res: Response) {
    try {
      const organizationId = req.user?.organizationId;
      const requestedBy = req.user?.id;
      if (!organizationId || !requestedBy) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const validatedData = createOrderSchema.parse(req.body);
      const order = await supplierService.createOrder(organizationId, requestedBy, validatedData);
      
      res.status(201).json({
        success: true,
        data: order
      });
    } catch (error) {
      console.error('Error creating order:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create order'
      });
    }
  }

  async getOrders(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        supplierId: req.query.supplierId as string,
        locationId: req.query.locationId as string,
        status: req.query.status as any,
        dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
        dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getOrders(organizationId, query);
      
      res.json({
        success: true,
        data: result.orders,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      });
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch orders'
      });
    }
  }

  async getOrderById(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const order = await supplierService.getOrderById(id, organizationId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Order not found'
        });
      }

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      console.error('Error fetching order:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch order'
      });
    }
  }

  async updateOrderStatus(req: Request, res: Response) {
    try {
      const organizationId = req.user?.organizationId;
      const approvedBy = req.user?.id;
      if (!organizationId || !approvedBy) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const { status } = req.body;
      
      const order = await supplierService.updateOrderStatus(id, organizationId, status, approvedBy);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Order not found'
        });
      }

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      console.error('Error updating order status:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update order status'
      });
    }
  }

  // Delivery endpoints
  async createDelivery(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const validatedData = createDeliverySchema.parse(req.body);
      const delivery = await supplierService.createDelivery(organizationId, validatedData);
      
      res.status(201).json({
        success: true,
        data: delivery
      });
    } catch (error) {
      console.error('Error creating delivery:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create delivery'
      });
    }
  }

  async getDeliveries(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        supplierId: req.query.supplierId as string,
        locationId: req.query.locationId as string,
        status: req.query.status as any,
        dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
        dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getDeliveries(organizationId, query);
      
      res.json({
        success: true,
        data: result.deliveries,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      });
    } catch (error) {
      console.error('Error fetching deliveries:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch deliveries'
      });
    }
  }

  async updateDeliveryStatus(req: Request, res: Response) {
    try {
      const organizationId = req.user?.organizationId;
      const receivedBy = req.user?.id;
      if (!organizationId || !receivedBy) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const { status } = req.body;
      
      const delivery = await supplierService.updateDeliveryStatus(id, organizationId, status, receivedBy);
      
      if (!delivery) {
        return res.status(404).json({
          success: false,
          error: 'Delivery not found'
        });
      }

      res.json({
        success: true,
        data: delivery
      });
    } catch (error) {
      console.error('Error updating delivery status:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update delivery status'
      });
    }
  }

  // Invoice endpoints
  async createInvoice(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const validatedData = createInvoiceSchema.parse(req.body);
      const invoice = await supplierService.createInvoice(organizationId, validatedData);
      
      res.status(201).json({
        success: true,
        data: invoice
      });
    } catch (error) {
      console.error('Error creating invoice:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create invoice'
      });
    }
  }

  async getInvoices(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        supplierId: req.query.supplierId as string,
        locationId: req.query.locationId as string,
        status: req.query.status as any,
        dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
        dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getInvoices(organizationId, query);
      
      res.json({
        success: true,
        data: result.invoices,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      });
    } catch (error) {
      console.error('Error fetching invoices:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch invoices'
      });
    }
  }

  async updateInvoiceStatus(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { id } = req.params;
      const { status } = req.body;
      
      const invoice = await supplierService.updateInvoiceStatus(id, organizationId, status);
      
      if (!invoice) {
        return res.status(404).json({
          success: false,
          error: 'Invoice not found'
        });
      }

      res.json({
        success: true,
        data: invoice
      });
    } catch (error) {
      console.error('Error updating invoice status:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update invoice status'
      });
    }
  }

  // Price change endpoints
  async createPriceChange(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const validatedData = createPriceChangeSchema.parse(req.body);
      const priceChange = await supplierService.createPriceChange(organizationId, validatedData);
      
      res.status(201).json({
        success: true,
        data: priceChange
      });
    } catch (error) {
      console.error('Error creating price change:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create price change'
      });
    }
  }

  // Performance metrics endpoints
  async getPerformanceMetrics(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const query = {
        supplierId: req.query.supplierId as string,
        locationId: req.query.locationId as string,
        period: req.query.period as string,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await supplierService.getPerformanceMetrics(organizationId, query);
      
      res.json({
        success: true,
        data: result.metrics,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          pages: Math.ceil(result.total / query.limit)
        }
      });
    } catch (error) {
      console.error('Error fetching performance metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance metrics'
      });
    }
  }

  async calculatePerformanceMetrics(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const { supplierId, locationId, period } = req.params;
      const metric = await supplierService.calculatePerformanceMetrics(organizationId, supplierId, locationId, period);
      
      res.json({
        success: true,
        data: metric
      });
    } catch (error) {
      console.error('Error calculating performance metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to calculate performance metrics'
      });
    }
  }

  // Supplier account methods
  async getSupplierAccounts(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const accounts = await supplierService.getSupplierAccounts(organizationId);

      res.json({
        success: true,
        data: accounts
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get supplier accounts'
      });
    }
  }

  async createSupplierAccount(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const account = await supplierService.createSupplierAccount(req.body, organizationId);

      res.status(201).json({
        success: true,
        data: account
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create supplier account'
      });
    }
  }

  async deleteSupplierAccount(req: Request, res: Response) {
    try {
      const organizationId = await this.getOrganizationId(req);
      if (!organizationId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const accountId = req.params.id;
      if (!accountId) {
        return res.status(400).json({ error: 'Account ID is required' });
      }

      await supplierService.deleteSupplierAccount(accountId, organizationId);

      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete supplier account';
      const status = message.includes('not found') ? 404 : 500;
      res.status(status).json({
        success: false,
        error: message
      });
    }
  }
}
