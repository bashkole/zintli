import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { PrismaClient } from '@prisma/client';
import { SupplierService } from '../../src/services/supplierService';

// Mock Prisma Client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    supplier: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    product: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    delivery: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    invoice: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    priceChange: {
      create: jest.fn(),
    },
    performanceMetric: {
      upsert: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  })),
}));

describe('SupplierService', () => {
  let supplierService: SupplierService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = new PrismaClient();
    supplierService = new SupplierService();
  });

  describe('createSupplier', () => {
    it('should create a supplier successfully', async () => {
      const organizationId = 'org-123';
      const supplierData = {
        name: 'Test Supplier',
        contactPerson: 'John Doe',
        email: 'john@test.com',
        phone: '+1234567890',
        address: { street: '123 Main St', city: 'Test City' },
        notes: 'Test notes',
        accounts: [
          {
            locationId: 'loc-123',
            accountNumber: 'ACC-001',
            creditTerms: 'Net 30',
            isActive: true
          }
        ]
      };

      const expectedSupplier = {
        id: 'supplier-123',
        ...supplierData,
        organizationId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: [
          {
            id: 'account-123',
            supplierId: 'supplier-123',
            ...supplierData.accounts[0],
            createdAt: new Date(),
            updatedAt: new Date(),
            location: { id: 'loc-123', name: 'Test Location' }
          }
        ]
      };

      mockPrisma.supplier.create.mockResolvedValue(expectedSupplier);

      const result = await supplierService.createSupplier(organizationId, supplierData);

      expect(mockPrisma.supplier.create).toHaveBeenCalledWith({
        data: {
          ...supplierData,
          organizationId,
          accounts: {
            create: supplierData.accounts.map(account => ({
              ...account,
              supplierId: undefined
            }))
          }
        },
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        }
      });

      expect(result).toEqual(expectedSupplier);
    });

    it('should create a supplier without accounts', async () => {
      const organizationId = 'org-123';
      const supplierData = {
        name: 'Test Supplier',
        contactPerson: 'John Doe',
        email: 'john@test.com'
      };

      const expectedSupplier = {
        id: 'supplier-123',
        ...supplierData,
        organizationId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: []
      };

      mockPrisma.supplier.create.mockResolvedValue(expectedSupplier);

      const result = await supplierService.createSupplier(organizationId, supplierData);

      expect(mockPrisma.supplier.create).toHaveBeenCalledWith({
        data: {
          ...supplierData,
          organizationId,
          accounts: undefined
        },
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        }
      });

      expect(result).toEqual(expectedSupplier);
    });
  });

  describe('getSuppliers', () => {
    it('should return suppliers with pagination', async () => {
      const organizationId = 'org-123';
      const query = {
        search: 'test',
        isActive: true,
        page: 1,
        limit: 10
      };

      const mockSuppliers = [
        {
          id: 'supplier-1',
          name: 'Test Supplier 1',
          organizationId,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          accounts: []
        },
        {
          id: 'supplier-2',
          name: 'Test Supplier 2',
          organizationId,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          accounts: []
        }
      ];

      mockPrisma.supplier.findMany.mockResolvedValue(mockSuppliers);
      mockPrisma.supplier.count.mockResolvedValue(2);

      const result = await supplierService.getSuppliers(organizationId, query);

      expect(mockPrisma.supplier.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
          isActive: true,
          OR: [
            { name: { contains: 'test', mode: 'insensitive' } },
            { contactPerson: { contains: 'test', mode: 'insensitive' } },
            { email: { contains: 'test', mode: 'insensitive' } }
          ]
        },
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        },
        orderBy: { name: 'asc' },
        skip: 0,
        take: 10
      });

      expect(result).toEqual({
        suppliers: mockSuppliers,
        total: 2
      });
    });
  });

  describe('createOrder', () => {
    it('should create an order with calculated total amount', async () => {
      const organizationId = 'org-123';
      const requestedBy = 'user-123';
      const orderData = {
        supplierId: 'supplier-123',
        locationId: 'loc-123',
        notes: 'Test order',
        expectedDate: new Date('2024-12-25'),
        orderLines: [
          {
            productId: 'product-1',
            quantity: 10,
            unitPrice: 5.50,
            notes: 'Test product 1'
          },
          {
            productId: 'product-2',
            quantity: 5,
            unitPrice: 12.00,
            notes: 'Test product 2'
          }
        ]
      };

      const expectedOrder = {
        id: 'order-123',
        orderNumber: 'ORD-000001',
        ...orderData,
        totalAmount: 115.00, // (10 * 5.50) + (5 * 12.00)
        organizationId,
        requestedBy,
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
        supplier: { id: 'supplier-123', name: 'Test Supplier' },
        location: { id: 'loc-123', name: 'Test Location' },
        orderLines: [
          {
            id: 'line-1',
            orderId: 'order-123',
            ...orderData.orderLines[0],
            totalPrice: 55.00
          },
          {
            id: 'line-2',
            orderId: 'order-123',
            ...orderData.orderLines[1],
            totalPrice: 60.00
          }
        ]
      };

      mockPrisma.order.create.mockResolvedValue(expectedOrder);

      const result = await supplierService.createOrder(organizationId, requestedBy, orderData);

      expect(mockPrisma.order.create).toHaveBeenCalledWith({
        data: {
          ...orderData,
          orderNumber: expect.any(String),
          totalAmount: 115.00,
          organizationId,
          requestedBy,
          orderLines: {
            create: [
              {
                ...orderData.orderLines[0],
                totalPrice: 55.00
              },
              {
                ...orderData.orderLines[1],
                totalPrice: 60.00
              }
            ]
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

      expect(result).toEqual(expectedOrder);
    });
  });

  describe('calculatePerformanceMetrics', () => {
    it('should calculate performance metrics correctly', async () => {
      const organizationId = 'org-123';
      const supplierId = 'supplier-123';
      const locationId = 'loc-123';
      const period = '2024-12';

      const mockOrders = [
        {
          id: 'order-1',
          createdAt: new Date('2024-12-01'),
          expectedDate: new Date('2024-12-03'),
          status: 'DELIVERED',
          deliveries: [
            {
              status: 'DELIVERED',
              deliveredAt: new Date('2024-12-02')
            }
          ]
        },
        {
          id: 'order-2',
          createdAt: new Date('2024-12-05'),
          expectedDate: new Date('2024-12-07'),
          status: 'DELIVERED',
          deliveries: [
            {
              status: 'DELIVERED',
              deliveredAt: new Date('2024-12-08')
            }
          ]
        }
      ];

      const expectedMetric = {
        id: 'metric-123',
        supplierId,
        locationId,
        period,
        deliveryTime: 1.5, // Average of 1 and 2 days
        reliability: 50, // 1 out of 2 orders on time
        totalOrders: 2,
        onTimeOrders: 1,
        organizationId,
        createdAt: new Date(),
        supplier: { id: supplierId, name: 'Test Supplier' },
        location: { id: locationId, name: 'Test Location' }
      };

      mockPrisma.order.findMany.mockResolvedValue(mockOrders);
      mockPrisma.performanceMetric.upsert.mockResolvedValue(expectedMetric);

      const result = await supplierService.calculatePerformanceMetrics(
        organizationId,
        supplierId,
        locationId,
        period
      );

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith({
        where: {
          organizationId,
          supplierId,
          locationId,
          createdAt: {
            gte: expect.any(Date),
            lt: expect.any(Date)
          },
          status: 'DELIVERED'
        },
        include: {
          deliveries: true
        }
      });

      expect(mockPrisma.performanceMetric.upsert).toHaveBeenCalledWith({
        where: {
          supplierId_locationId_period: {
            supplierId,
            locationId,
            period
          }
        },
        update: {
          deliveryTime: 1.5,
          reliability: 50,
          totalOrders: 2,
          onTimeOrders: 1
        },
        create: {
          supplierId,
          locationId,
          period,
          deliveryTime: 1.5,
          reliability: 50,
          totalOrders: 2,
          onTimeOrders: 1,
          organizationId
        },
        include: {
          supplier: true,
          location: true
        }
      });

      expect(result).toEqual(expectedMetric);
    });
  });
});
